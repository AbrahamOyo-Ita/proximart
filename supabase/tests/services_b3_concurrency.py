"""Verify accept_quote row-lock contention without committing test events.

Set PROXIMART_TEST_DATABASE_URL in CI. On the development Mac, the script reads
the Proximart database password from Keychain. It creates a private test fixture,
commits only the fixture. Acceptance transactions roll back, preserving the
append-only event invariant. The fixture is removed in finally.
"""

from __future__ import annotations

import os
import subprocess
import threading
import uuid
from concurrent.futures import ThreadPoolExecutor

import psycopg


def connect() -> psycopg.Connection:
    url = os.environ.get("PROXIMART_TEST_DATABASE_URL")
    if url:
        return psycopg.connect(url, connect_timeout=10)
    password = subprocess.check_output(
        [
            "security",
            "find-generic-password",
            "-s",
            "Proximart Supabase Database",
            "-a",
            "proximart",
            "-w",
        ],
        text=True,
    ).strip()
    return psycopg.connect(
        host="aws-1-eu-west-1.pooler.supabase.com",
        port=5432,
        dbname="postgres",
        user="postgres.ybsrypcofwdgtzoocpoc",
        password=password,
        sslmode="require",
        connect_timeout=10,
    )


customer_id = uuid.uuid4()
professional_user_id = uuid.uuid4()
professional_id = uuid.uuid4()
address_id = uuid.uuid4()
request_id = uuid.uuid4()
quote_id = uuid.uuid4()
run_tag = uuid.uuid4().hex
first_locked = threading.Event()
release_first = threading.Event()


def authenticate(connection: psycopg.Connection) -> None:
    connection.execute("set local role authenticated")
    connection.execute(
        "select set_config('request.jwt.claim.sub', %s, true)",
        (str(customer_id),),
    )


def first_accept() -> uuid.UUID:
    with connect() as connection:
        try:
            authenticate(connection)
            booking_id = connection.execute(
                "select public.accept_quote(%s,%s)",
                (quote_id, f"b3-accept-a-{run_tag}"),
            ).fetchone()[0]
            first_locked.set()
            count = connection.execute(
                "select count(*) from public.bookings where request_id=%s",
                (request_id,),
            ).fetchone()[0]
            assert count == 1, f"first transaction sees {count} bookings"
            assert release_first.wait(timeout=90), "second session did not finish"
            return booking_id
        finally:
            connection.rollback()


def blocked_accept() -> str:
    assert first_locked.wait(timeout=90), "first session did not acquire row lock"
    with connect() as connection:
        try:
            authenticate(connection)
            connection.execute("set local lock_timeout='1500ms'")
            try:
                connection.execute(
                    "select public.accept_quote(%s,%s)",
                    (quote_id, f"b3-accept-b-{run_tag}"),
                )
            except psycopg.errors.LockNotAvailable:
                return "blocked"
            raise AssertionError("second acceptance bypassed the request row lock")
        finally:
            connection.rollback()
            release_first.set()


with connect() as connection:
    fixture_committed = False
    try:
        area_id, city_id, category_id = connection.execute(
            """select a.id, a.city_id, c.id from public.areas a
            cross join public.service_categories c
            where a.slug='marian' and c.slug='electrician'"""
        ).fetchone()
        connection.execute(
            """insert into auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at)
            values(%s,'00000000-0000-0000-0000-000000000000','authenticated',
              'authenticated',%s,'',now()),
              (%s,'00000000-0000-0000-0000-000000000000','authenticated',
              'authenticated',%s,'',now())""",
            (
                customer_id,
                f"b3-concurrency-customer-{run_tag}@example.invalid",
                professional_user_id,
                f"b3-concurrency-pro-{run_tag}@example.invalid",
            ),
        )
        connection.execute(
            """insert into public.addresses(id,owner_id,area_id,label,line)
            values(%s,%s,%s,'Test','12 Concurrency Street')""",
            (address_id, customer_id, area_id),
        )
        connection.execute(
            """insert into public.professional_profiles
            (id,owner_id,display_name,slug,city_id,base_area_id,status)
            values(%s,%s,'Concurrency Professional',%s,%s,%s,'active')""",
            (
                professional_id,
                professional_user_id,
                f"b3-concurrency-{run_tag}",
                city_id,
                area_id,
            ),
        )
        connection.execute(
            """insert into public.service_requests
            (id,customer_id,category_id,description,area_id,status,idempotency_key,input_hash)
            values(%s,%s,%s,'Repair the circuit and inspect the kitchen wiring.',
              %s,'quoted',%s,'fixture')""",
            (request_id, customer_id, category_id, area_id, f"b3-req-{run_tag}"),
        )
        connection.execute(
            """insert into public.request_private(request_id,address_id,point)
            select %s,%s,centroid from public.areas where id=%s""",
            (request_id, address_id, area_id),
        )
        connection.execute(
            """insert into public.quotations
            (id,request_id,professional_id,proposed_window,total_kobo,
              idempotency_key,input_hash)
            values(%s,%s,%s,tstzrange(now()+interval '1 day',
              now()+interval '1 day 2 hours','[)'),10000,%s,'fixture')""",
            (quote_id, request_id, professional_id, f"b3-quote-{run_tag}"),
        )
        connection.commit()
        fixture_committed = True

        with ThreadPoolExecutor(max_workers=2) as executor:
            first = executor.submit(first_accept)
            second = executor.submit(blocked_accept)
            try:
                assert second.result(timeout=120) == "blocked"
                first.result(timeout=120)
            except Exception:
                release_first.set()
                if first.done() and first.exception() is not None:
                    print(f"first session failed: {first.exception()!r}")
                raise
        assert connection.execute(
            "select count(*) from public.bookings where request_id=%s", (request_id,)
        ).fetchone()[0] == 0, "rolled-back acceptance left a booking"
        print("PASS: concurrent acceptance waits on the request row lock; no test event committed")
    finally:
        connection.rollback()
        if fixture_committed:
            with connection.transaction():
                connection.execute(
                    "delete from public.quotations where id=%s", (quote_id,)
                )
                connection.execute(
                    "delete from public.request_private where request_id=%s", (request_id,)
                )
                connection.execute(
                    "delete from public.service_requests where id=%s", (request_id,)
                )
                connection.execute(
                    "delete from public.professional_profiles where id=%s", (professional_id,)
                )
                connection.execute(
                    "delete from public.addresses where id=%s", (address_id,)
                )
                connection.execute(
                    "delete from public.user_roles where user_id in (%s,%s)",
                    (customer_id, professional_user_id),
                )
                connection.execute(
                    "delete from public.profile_private where user_id in (%s,%s)",
                    (customer_id, professional_user_id),
                )
                connection.execute(
                    "delete from public.accounts where auth_user_id in (%s,%s)",
                    (customer_id, professional_user_id),
                )
                connection.execute(
                    "delete from public.profiles where id in (%s,%s)",
                    (customer_id, professional_user_id),
                )
                connection.execute(
                    "delete from auth.users where id in (%s,%s)",
                    (customer_id, professional_user_id),
                )
