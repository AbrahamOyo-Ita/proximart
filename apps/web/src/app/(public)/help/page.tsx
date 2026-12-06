import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/layout/prose-page";

export const metadata: Metadata = { title: "Help Centre — Proximart" };

export default function HelpPage() {
  return (
    <ProsePage
      eyebrow="Help Centre"
      title="How to get help, quickly"
      intro="Most questions are answered below. Anything about money or a job in progress goes to a person, not a bot."
    >
      <section>
        <h2>Something went wrong with a job or order</h2>
        <p>
          Open <strong>Activity</strong> and choose the job. “Report a problem” starts a Resolution
          Centre case: upload photos, the chat, and any receipt. Money paid through Proximart is
          held until the job is confirmed, so a case started in time can still stop a payout.
        </p>
      </section>

      <section>
        <h2>How long does a case take?</h2>
        <p>
          A person reads every case and replies within two working days. Refunds for card payments
          land back on the card in 3–7 working days; transfers are refunded to the account that paid.
        </p>
      </section>

      <section>
        <h2>Verification and the Integrity Score</h2>
        <p>
          Every badge lists what was checked — identity, business address or trade references. The
          Integrity Score is built from completed jobs, review consistency and how disputes end.
          Providers can see their own breakdown and ask for a review.
        </p>
      </section>

      <section>
        <h2>Bills and top-ups</h2>
        <p>
          Airtime, data, electricity and TV receipts are kept in Activity for 12 months. If a token
          does not arrive, the purchase shows as pending and retries itself; nothing is charged
          twice.
        </p>
      </section>

      <section>
        <h2>Still stuck?</h2>
        <p>
          Email <a href="mailto:support@proximart.ng">support@proximart.ng</a> with your phone number
          and the job or purchase ID. Or read{" "}
          <Link href="/terms">the terms</Link> and <Link href="/privacy">privacy notice</Link>.
        </p>
      </section>
    </ProsePage>
  );
}
