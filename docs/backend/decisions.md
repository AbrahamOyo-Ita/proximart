# Backend decisions

## 2026-12-07: staged schema rollout

The repository has no Supabase backend yet. Start with identity, staff and audit
boundaries. Domain transaction tables and RPCs are intentionally absent until
their complete invariants and tests can land together. The frontend remains on
typed mock repositories; no production persistence is implied.

Accounts contain only public profile fields. Contact details live in
`account_private`. Staff assignments are service-only and checked against the
database, never against a client-supplied claim. City Manager scope is stored
on each membership and must be checked by every later city-scoped staff RPC.
The initial migration exposes no client writes. Later RPCs must add the
authorised mutation path and append an audit entry in the same transaction.

`log_audit` is intentionally restricted to `service_role` for now. Later staff
security-definer RPCs must call it only after checking the relevant permission.
Direct authenticated execution would allow fabricated audit records.

The shared Zod schemas currently require `is_demo: true` for many entities.
That is incompatible with real rows. A coordinated frontend/shared-contract
change is required before switching `NEXT_PUBLIC_DATA_SOURCE` to Supabase;
this migration does not silently change those schemas.

The existing admin permission matrix allows Admin to issue refunds while the
backend task limits refund authority to Finance and Super Admin. The safer
backend rule will be Finance and Super Admin, pending product review.

## 2026-12-07: hosted project and verification

The Proximart project is `ybsrypcofwdgtzoocpoc` in the separate Thr3Creates
Supabase organisation (`ptlabahrdosljqnvenpd`), region `eu-west-1`. The
Abraham Oyo-Ita Supabase CLI login remains the default on this machine;
Proximart uses a separate macOS Keychain credential passed per command. The
database password is stored in Keychain, not in this repository.

The identity and staff migrations were applied to the hosted project. The local
Supabase stack cannot run because Docker or Podman is unavailable. The hosted
`supabase test db --remote` command also requires Docker for its runner. Its
pgTAP SQL was instead executed directly against the hosted database inside a
rolled-back transaction; 26 assertions passed across schema and actor RLS
checks. The full role-by-role and concurrency matrix is still required as the
domain tables and transition functions are added. TypeScript database types
were generated from the hosted `public` schema into
`packages/shared/src/database.types.ts`.

Supabase's security advisor initially flagged the authenticated staff helper
functions in the exposed `public` schema. A second migration moved them to
`app_private`, which is not exposed by PostgREST. The security advisor then
reported no warnings.

## B1 audit and planning decisions (2026-12-07)

- The existing Supabase project was already initialised. B1 changed no migration and made no hosted schema change. The CLI converted its local `config.jsonc` to `config.toml`; the converted TOML validates. Local Auth uses `http://localhost:3000`, no email confirmation, and phone OTP confirmation for the test number `+2348012345678` with code `123456`. This fixed test OTP is local-only configuration, not a production credential. Local password minimum is eight characters, matching the shared signup schema.
- The richer PRD transaction states are the proposed database enums. The shorter customer and seller statuses are repository projections until the shared contract is updated together with mocks and hooks. There will be one source of truth for each transaction, not separate customer and seller status columns.
- Address, exact location, phone, payout account, verification document and payment target data live in private tables or encrypted columns. Public listing rows expose area and safe metadata only. Public distance is server-computed and rounded to 0.5 km.
- B2 will treat the mock checkout, bill simulation and caller-supplied fee/total as demo-only. Production payment and bill status require verified Paystack/VTpass events. Refund authority is Finance and Super Admin; the broader Admin UI permission is a contract gap for review.
- Creation commands require an idempotency key and input hash. B2 must change repository method signatures that currently omit the key before real traffic uses them.
- Staff actor and city come from Auth plus database memberships, never from the `AdminActor` argument in mock methods. Sensitive reads and writes require an audit reason. The existing `staff_memberships.city` text will later become a city FK or checked enum; deployed migrations remain untouched.
- Avoid a stored customer wallet and custodial deposit claims until legal review. Launch money flows use Paystack verification and provider splits or direct handover deposits, with UI copy reflecting the actual protection model.
- The 500 MB limit does not justify deleting financial or audit records early. At 400 MB, alert and plan an upgrade; only ephemeral data is pruned or archived. Exact retention periods and schema inventory are in `schema-plan.md`.
- Local `supabase db reset` and `supabase test db` remain unavailable without Docker or Podman. That is a B2 gate, not a reason to claim the schema is tested locally. B1 itself is documentation and local configuration only.

## B2 core implementation decisions (2026-12-07)

- The deployed B0 `accounts`, `account_private`, `staff_memberships`, and `audit_logs` migrations remain unchanged. New Auth users also receive an `accounts` row so the existing audit FK works. The B2 `staff_roles` table is authoritative for new staff RPCs; B0 `staff_memberships` remains for legacy tests only and must be retired in a later migration. `log_audit` keeps its B0 signature but now resolves staff from `staff_roles`. The old `has_role(staff_role)` helper remains for compatibility; new code uses `has_staff_role` and the overloaded `has_role(marketplace_role)`.
- `profiles.id` equals `auth.users.id`, so it cannot have an independent UUID default. This is the required exception to the general UUID default rule. The Auth insert trigger creates `profiles`, `profile_private`, the baseline customer role, and the B0 compatibility `accounts` row. Existing users are backfilled. An Auth update trigger keeps private phone/email and `phone_verified_at` in sync. `public_profiles` is an intentionally fixed-column, security-barrier view that exposes only display name fields, avatar path, city, and area; its owner bypasses `profiles` owner-only RLS, so any new view column needs security review.
- Owners can update only the granted safe columns of `profiles`. `phone_verified_at` is copied from Auth at creation and remains service-controlled. `profile_private` is owner-readable and service-written. Date of birth is nullable and unused. An `agent` marketplace role cannot be self-granted because agent status implies platform vetting.
- `staff_roles` has no client write grant. A super admin grants a role through `grant_staff_role` with a reason, and the grant and audit entry share one transaction. The first super admin must be provisioned by a tightly controlled service-role operation after the person has a verified Auth account; there is no public bootstrap path. City managers can edit an existing city and its areas or create areas within their assigned city. Only Admin or Super Admin can create a city or change a feature flag or app config. All these writes are audited RPCs.
- `addresses`, `devices`, and `blocked_users` allow owner-only reads and narrow owner writes. The address count trigger locks the profile row to enforce the ten-address limit across concurrent inserts. Device trust is service-controlled. Blocking is symmetric for policy checks, though only the blocker sees their block list.
- The requested seven feature flags start `false`. Rentals, spaces, calling, and promotions are release 2. AI, business claims, and advanced verification have no complete backend or vendor integration yet, so enabling them would misrepresent readiness. `app_config` keys are private by default. No secrets belong in either table; secrets belong in Vault or Edge Function environment references.
- The seed contains approximate area centroids for discovery, not exact premises. `8-miles` requires area slugs to allow a leading digit. Public geography rows show only active cities and areas. City and area reads currently expose centroids, which are area-level approximations; private user points remain in owner-only tables.
- B2 was applied to the linked Proximart project. Local `supabase db reset` and `supabase test db` were attempted and failed because the local database service is unavailable. Hosted pgTAP files ran in rolled-back transactions; 73 new B2 assertions passed. Generated database types came from `--remote`. The shared domain contracts need coordinated mapping before the Supabase repository can replace mocks: `City` expects `currency`, `latitude`, and `longitude`; `Area` expects `city_slug` and non-null `blurb`; `AuthAccount` and `Profile` are assembled projections; `FeatureFlag` expects `rollout_percent` and a city array that B2 does not store. None of those domain types was silently changed.

## B5 messaging, trust, disputes, support and storage decisions (2026-12-07)

- **Interim B3 tables retired.** B5 `disputes` replaces `service_disputes`, and `reviews` replaces `booking_reviews`. The hand-off migration refuses to run if either old table holds rows, so nothing is dropped silently. `booking_transition` now refuses `disputed` and `resolved`: a case is opened only through `open_dispute` and decided only through `decide_dispute`, which share `app_private.apply_booking_transition` with it. The B3 transition test was updated to match.
- **Payments are not built yet (B4 was skipped).** Opening a case sets `bookings.settlement_hold` and links the case; the settlement job must skip held bookings. Decisions never move money: refund outcomes insert `refund_requests` (pending) for a Finance Officer, matching the PRD rule that Resolution can only recommend refunds. A refund outcome needs `payment_state = 'paid'`, so it cannot be issued until verified payments exist. The hold lifts when the case closes: after the 7-day appeal window, or when an appeal is decided.
- **Transaction kinds.** Disputes, reviews, conversations and calls use typed foreign keys. Only bookings (and service requests for chat) exist today; other kinds raise `0A000` with a plain message until their tables land and add their FK column and relax the check.
- **Appeals.** Either party, once, within 7 days of the decision. The appeal goes to the least-loaded active Resolution Officer other than the original officer and the parties; if none exists it stays unassigned and an admin assigns it (`assign_dispute` refuses the original officer). Overturning reverses the sanctions (points restored through `appeal_successful`, pending refund requests withdrawn) and closes the case; a different outcome after an overturn needs a new case. The decision deadline is approximated as 7 calendar days after the 48-hour response window, since working days and public holidays are not modelled.
- **Integrity Score v1.** Implemented in `app_private.compute_integrity_score` with the PRD weights; tunables are in `app_config.integrity_score_v1`. Verification is read from approved cases and the phone OTP timestamp; event points count only in the dispute factor, so verification and review events carry 0 points and exist for traceability. Neutral values when there is no data: completion 10, punctuality 5, response 5, reviews use the Bayesian prior (3.5 over 5 virtual reviews). New providers (fewer than 3 completed bookings) get a null score; `professional_profiles.integrity_score` stores 50 for them because ranking needs a number. **New provider fairness (PRD 15.7):** reviews on a provider's first 3 completed bookings count with weight `first_jobs_weight` (2) in the review factor; the public `rating_avg` stays the plain average. **Fake review controls (PRD 15.3):** three or more 5-star reviews in 30 days from accounts created in the same calendar week raise one `review_ring_same_week` fraud flag on the provider; it alerts staff and hides nothing. Device and payment fingerprint checks are not built: `devices.installation_id` is unique per account, so two accounts cannot share a device row, and payments arrive with B4.
- **Reviews.** Only `customer_confirmed` or `reviewed` bookings, within 14 days of `closed_at`. A booking that ended in a `resolved` case is not reviewable; that is the safer reading. Provider-to-customer ratings are private (author and staff only). Review photos are paths in the public `listing-images` bucket under the author's prefix.
- **Chat.** Deleting for everyone moves the body and metadata to `message_deleted_content`, readable only by staff with a live grant, so a case opened later still has the evidence. "Delete for me" is a client-side preference and is not stored. Contexts other than service requests and bookings are reserved: support uses `support_messages` and disputes use `dispute_responses`. The safety filter marks `metadata.safety_warning` for the recipient (it warns, never blocks) and raises a fraud flag only for off-platform payment phrases.
- **Realtime.** Private channel `conversation:{id}` with `realtime.broadcast_changes` triggers on `messages` (INSERT, UPDATE) and `message_reads` (INSERT). Member-only RLS on `realtime.messages` covers broadcast receive and presence send. The project's Realtime "Allow public access" setting must be off.
- **Staff access to chats** needs a case of the right type for the role (Support with an open ticket from a member, Resolution with a case on the conversation's booking, Moderator with an open report in the conversation, Admin and Super Admin with a fraud flag on a member). A grant lasts at most 24 hours, is audited, and posts a system note that members see. Staff who are members of the conversation cannot grant themselves access.
- **Verification.** Field verification (PRD 15.1): the provider asks with `submit_verification('field', null, '[]', key)`, which needs a professional profile and records its city. The City Manager for that city claims the case, uploads visit photos to `verification-docs` under their own prefix, calls `record_field_visit(case, photos, notes)` and decides. Approval needs a recorded visit, and only the visiting manager (or Admin and Super Admin) decides. Verification Officers and other cities' managers cannot claim field cases. Agents are not built, so only City Managers visit. The uploader cannot read their identity documents back. Only the assigned officer or manager, while the case is open, or Admin and Super Admin can read them. Every document open through `open_verification_document` is audited.
- **File deletion.** Supabase blocks deletes from `storage.objects` in SQL. Retention jobs delete the database rows and queue each file on the pgmq queue `storage_deletions` (`{bucket, path, reason, source_id}`). The `storage-deletions` Edge Function (`supabase/functions/storage-deletions`) claims batches with `claim_storage_deletions`, removes the files through the Storage API and calls `ack_storage_deletion`; failures are retried after 5 minutes and archived after 10 attempts. `proximart-storage-worker` cron (every 10 minutes, only when the queue has messages) calls it through pg_net using Vault secrets `proximart_project_url` and `proximart_storage_worker_secret`; the function compares the `x-worker-secret` header with its `STORAGE_WORKER_SECRET` env. Without those secrets the job is a no-op.
- **For the Edge Function engineer.** Service-role entry points: `open_call(conversation_id, caller_id)`, `close_call(call_id, status, started_at, ended_at)`, `raise_fraud_flag(...)`, `assign_dispute(...)`, `purge_verification_documents()`, `advance_disputes()`, `recompute_all_integrity_scores()`. Queues: `notifications` (now also `message.new`, `dispute.*`, `review.*`, `verification.*`, `support.reply`, `call.incoming`) and `storage_deletions`. Upload paths: `{user_id}/{uuid}.{ext}` everywhere, except chat files at `{conversation_id}/{user_id}/{uuid}.{ext}`. Linking functions check that the object exists and is owned by the caller. Signed URLs for verification documents should expire in 10 minutes and for chat files in 1 hour (PRD 15.1, 14.3).
- **Cron jobs added.** `proximart-purge-verification-documents` (daily 02:20 UTC), `proximart-advance-disputes` (every 15 minutes), `proximart-recompute-integrity` (daily 01:30 UTC), `proximart-storage-worker` (every 10 minutes).
- **Owner removals fixed (B2/B3 bugs found during B5).** Client soft deletes (`update ... set deleted_at`) on `blocked_users`, `addresses` and `devices` were rejected, because Postgres checks the updated row against SELECT policies that hide deleted rows. Owners now call `block_user`, `unblock_user`, `remove_address` and `remove_device`, and the direct `deleted_at` grant is withdrawn. `block_user` also re-blocks after an unblock, which the unique key prevented before. Separately, the signed-in read policies on `professional_services`, `service_packages`, `portfolio_items`, `professional_categories`, `availability_rules` and `availability_exceptions` wrote an unqualified `deleted_at` inside a subquery on `professional_profiles`, so it meant the profile's column and removed catalogue rows stayed visible to every signed-in user. The policies were recreated with the row's own column. Migration `20261207100850_b5_owner_removals`.
- **B5 verification and release.** Local Supabase cannot run here (Docker Desktop needs macOS 14; this Mac runs 12.7). Before the push, a rolled-back dry run on the hosted project applied all 14 migrations and ran each pgTAP file. All 14 were then applied with `db push` on 2026-12-07, and every suite ran again against the live schema in rolled-back transactions: b5_messaging_trust 92/92, b5_followups 41/41, identity 14/14 and 12/12, core 38/38 and 35/35, services RLS 41/41, flow 37/37, transitions 687/687. Types were regenerated with `--linked`. `services_b3_concurrency.py` commits data and was not re-run; B5 does not change `accept_quote`.

## B4 payments and B6 commerce, rentals and spaces (2026-12-07)

- **Money is verified server-side only.** `create_payment_intent` prices from the database
  (never the browser), `apply_payment_result` runs only after the Edge Function re-verifies the
  charge with Paystack. An amount or currency mismatch fails the payment and raises a
  `payment_amount_mismatch` flag for Finance. A late success on a cancelled item is refunded
  automatically.
- **One live payment per transaction** (partial unique index); refunds can never exceed the
  payment (`refunded_kobo <= amount_kobo` plus a trigger over the refund rows).
- **Fees live in `app_config.fees_v1`**: services 5% (min ₦100, cap ₦5,000), stores 3%, used
  items 0% under ₦20,000 then 3%, rentals and spaces 5% of the fee (deposits are never
  commissioned). Refunds at or under ₦20,000 from cancellations are approved automatically;
  larger ones and every Resolution decision wait for Finance.
- **Payouts** need a Paystack-verified account (`set_payout_account`, service role only). Changing
  it holds payouts for 24 hours. `recipient_code` is never readable by clients. Settlements are
  scheduled daily and held while any case, refund request or settlement hold is open. Transfers
  use the settlement reference as Paystack's reference, so a retry cannot pay twice.
- **Booking cancellation guard removed.** B3 refused to cancel a paid booking until refunds
  existed; that guard is gone and a paid cancellation now creates the refund.
- **Disputes, reviews and chat cover orders, rentals and spaces** through typed FKs, not a
  polymorphic id. Integrity Scores now cover sellers and owners as well as professionals.
- **Rentals and spaces stay behind the `rentals` and `spaces` flags (off).** Date ranges use a
  gist exclusion constraint, so two approved bookings can never overlap. Handover and return
  need photo evidence from the owner; a deposit claim cannot exceed the deposit, and whatever is
  not claimed is returned automatically.
- **Fake-review signals.** Device fingerprints (SHA-256 only, recorded by a service-role
  function) and Paystack card signatures are compared between reviewer and provider. A match
  raises a high-severity flag for staff; it never hides a review on its own.
- **`helpful_count` is a real column** maintained by a trigger on `review_helpful_votes`. You
  cannot vote on a review you wrote or received.
- **`integrity_score` is nullable in the shared types** (`integrityScoreSchema`) to match the
  database: `null` is a new provider and is shown as "New provider", never as zero. The review
  body limit in `reviewDraftSchema` is now 1,000 characters, matching the database and PRD.
