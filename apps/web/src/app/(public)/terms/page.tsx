import type { Metadata } from "next";
import { ProsePage } from "@/components/layout/prose-page";

export const metadata: Metadata = { title: "Terms of use — Proximart" };

export default function TermsPage() {
  return (
    <ProsePage
      eyebrow="Terms"
      title="Terms of use"
      intro="Plain-language terms for using Proximart. This is a preview build: no real payments are taken."
      updated="6 December 2026"
    >
      <section>
        <h2>What Proximart is</h2>
        <p>
          Proximart connects people in Calabar and Uyo with verified professionals, stores, hosts and
          sellers. Proximart is not the employer of any provider: the work is agreed between you and
          them, on the terms shown on the listing.
        </p>
      </section>

      <section>
        <h2>Accounts</h2>
        <ul>
          <li>One account per phone number. You are responsible for what happens on your account.</li>
          <li>You must be 18 or older to buy, sell or rent.</li>
          <li>Verification is required before a provider can take a paid job.</li>
        </ul>
      </section>

      <section>
        <h2>Payments</h2>
        <p>
          Prices are shown in naira and charged in naira. Payments made through Proximart Pay are
          held until the job is confirmed, then released. Card and transfer fees are shown before you
          pay.
        </p>
      </section>

      <section>
        <h2>Cancellations and disputes</h2>
        <p>
          Each listing states its cancellation window. A job reported through the Resolution Centre
          is reviewed by a person within two working days.
        </p>
      </section>

      <section>
        <h2>This preview</h2>
        <p>
          All listings, providers, stores and prices in this build are demo data. No payment is
          collected and no job is binding.
        </p>
      </section>
    </ProsePage>
  );
}
