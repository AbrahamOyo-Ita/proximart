import type { Metadata } from "next";
import { ProsePage } from "@/components/layout/prose-page";

export const metadata: Metadata = { title: "Privacy notice — Proximart" };

export default function PrivacyPage() {
  return (
    <ProsePage
      eyebrow="Privacy"
      title="Privacy notice"
      intro="What we collect, why we collect it, and how to get it removed. Written to be read once."
      updated="6 December 2026"
    >
      <section>
        <h2>What we collect</h2>
        <ul>
          <li>Your phone number, name and the city you choose.</li>
          <li>Jobs, orders and messages you create on Proximart.</li>
          <li>Location, only when you tap “Near me” and allow it in your browser.</li>
        </ul>
      </section>

      <section>
        <h2>Why we collect it</h2>
        <p>
          To show you results near you, to take payments, to verify providers and to resolve
          disputes. We do not sell personal data and we do not run third-party advertising trackers.
        </p>
      </section>

      <section>
        <h2>What others can see</h2>
        <p>
          A provider&apos;s business name, area, badges, ratings and Integrity Score are public. Your
          phone number is shared with a provider only after you start a job with them.
        </p>
      </section>

      <section>
        <h2>Your rights</h2>
        <p>
          Ask for a copy of your data, correct it, or delete your account by emailing{" "}
          <a href="mailto:privacy@proximart.ng">privacy@proximart.ng</a>. Deleting an account removes
          your listings; completed job records are kept for accounting for seven years.
        </p>
      </section>

      <section>
        <h2>This preview</h2>
        <p>
          The demo build stores your city choice and saved items in your own browser. Nothing leaves
          your device to a Proximart server.
        </p>
      </section>
    </ProsePage>
  );
}
