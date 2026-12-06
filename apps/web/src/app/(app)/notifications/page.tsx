import type { Metadata } from "next";
import { NotificationCentre } from "@/components/notifications/notification-centre";

export const metadata: Metadata = { title: "Notifications — Proximart", robots: { index: false } };

export default function NotificationsPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-5 sm:px-6">
      <header className="mb-4 flex flex-col gap-1">
        <h1 className="text-h2 font-semibold text-ink">Notifications</h1>
        <p className="text-body-sm text-ink-muted">
          What changed, what needs you, and nothing else. Every category and channel is yours to switch
          off.
        </p>
      </header>
      <NotificationCentre />
    </div>
  );
}
