"use client";

import {
  Avatar,
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  ProgressBar,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  VerificationSummary,
} from "@proximart/ui";
import { LifeBuoy, LockKeyhole, LogOut, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSessionStore } from "@/stores/session-store";
import { useUiStore } from "@/stores/ui-store";
import { formatDate } from "@/lib/dates";
import { useSignOut } from "@/features/auth/queries";

/**
 * Account: identity, trust and the two things people come here to change —
 * notifications and their PIN. Saved items read the same UI store the cards use.
 */
export default function AccountPage() {
  const user = useSessionStore((state) => state.user);
  const profile = useSessionStore((state) => state.profile);
  const role = useSessionStore((state) => state.role);
  const signOut = useSignOut();
  const router = useRouter();
  const savedIds = useUiStore((state) => state.savedIds);
  const [dealAlerts, setDealAlerts] = useState(false);
  const [bookingAlerts, setBookingAlerts] = useState(true);

  const name = user?.full_name ?? "Your account";

  return (
    <div className="pm-container flex flex-col gap-5 py-5">
      <header className="flex items-center gap-3">
        <Avatar name={name} src={user?.avatar_url ?? null} size="xl" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 className="truncate text-h3 font-semibold text-ink">{name}</h1>
          <p className="text-body-sm text-ink-muted">{user?.phone ?? "Not signed in"}</p>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="brand" size="sm">
              {role}
            </Badge>
            {profile ? (
              <Badge tone="neutral" size="sm">
                Joined {formatDate(profile.joined_at)}
              </Badge>
            ) : null}
          </div>
        </div>
      </header>

      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck aria-hidden="true" className="size-5 text-brand" strokeWidth={1.75} />
            <h2 className="text-body font-semibold text-ink">Integrity Score</h2>
          </div>
          <span className="text-h3 font-bold text-ink tabular">
            {profile?.integrity_score == null ? "New" : profile.integrity_score}
          </span>
        </div>
        {profile?.integrity_score == null ? (
          <p className="text-body-sm text-ink-muted">
            No score yet. It appears after your first few completed transactions.
          </p>
        ) : (
          <ProgressBar
            value={profile.integrity_score}
            max={100}
            hideValue
            tone={profile.integrity_score >= 70 ? "success" : "warning"}
          />
        )}
        <p className="text-caption text-ink-muted">
          Built from verification, completed jobs, review quality, dispute history, response time
          and how long you have been on Proximart. Tap any score in the app to see the breakdown.
        </p>
      </Card>

      <Tabs defaultValue="profile">
        <TabsList aria-label="Account sections">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="verification">Verification</TabsTrigger>
          <TabsTrigger value="saved">Saved ({savedIds.length})</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="pt-4">
          <Card className="flex flex-col gap-3">
            <h2 className="text-body font-semibold text-ink">Details</h2>
            <dl className="flex flex-col gap-2 text-body-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">Name</dt>
                <dd className="text-ink">{name}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">Phone</dt>
                <dd className="text-ink">{user?.phone ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">Email</dt>
                <dd className="text-ink">{user?.email ?? "Not added"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">City</dt>
                <dd className="text-ink">Calabar</dd>
              </div>
            </dl>
            <Divider />
            <p className="text-caption text-ink-muted">
              Changing your name or phone number needs a new verification. We do that on purpose: a
              verified badge has to mean something.
            </p>
          </Card>
        </TabsContent>

        <TabsContent value="verification" className="pt-4">
          <Card className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h2 className="text-body font-semibold text-ink">What we have checked</h2>
              <p className="text-body-sm text-ink-muted">
                A badge proves a fact we verified. It is not a guarantee of quality — the Integrity
                Score and reviews are what tell you how someone works.
              </p>
            </div>
            {profile && profile.verification.length > 0 ? (
              <VerificationSummary levels={profile.verification} />
            ) : (
              <Badge tone="warning">No checks completed yet</Badge>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="saved" className="pt-4">
          {savedIds.length === 0 ? (
            <EmptyState
              size="sm"
              illustration="no-results"
              title="Nothing saved yet"
              body="Tap the heart on any listing and it lands here — on this device."
              action={
                <Link
                  href="/explore"
                  className="inline-flex h-11 items-center rounded-md bg-brand px-4 text-body-sm font-medium text-white hover:bg-teal-500"
                >
                  Start exploring
                </Link>
              }
            />
          ) : (
            <Card className="flex flex-col gap-2">
              <h2 className="text-body font-semibold text-ink">{savedIds.length} saved items</h2>
              <p className="text-body-sm text-ink-muted">
                Saved on this device while you are signed in. Listing pages arrive in the next
                milestone, so saved items are stored by id only.
              </p>
              <ul className="flex flex-col gap-1 text-caption text-ink-muted">
                {savedIds.slice(0, 8).map((id) => (
                  <li key={id} className="truncate rounded-sm bg-surface-muted px-2 py-1 font-mono">
                    {id}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="settings" className="pt-4">
          <Card className="flex flex-col gap-4">
            <h2 className="text-body font-semibold text-ink">Notifications</h2>
            <Switch
              label="Booking updates"
              description="Confirmation, reminders and changes. Recommended."
              checked={bookingAlerts}
              onCheckedChange={setBookingAlerts}
            />
            <Switch
              label="Deals and offers"
              description="At most two a week, only from your city."
              checked={dealAlerts}
              onCheckedChange={setDealAlerts}
            />
            <Divider />
            <div className="flex flex-col gap-2">
              <h2 className="text-body font-semibold text-ink">Security and sessions</h2>
              <p className="text-body-sm text-ink-muted">
                See every device signed in to this account, change your password or number, and manage
                passkeys.
              </p>
              <Link
                href="/account/security"
                className="inline-flex min-h-11 w-fit items-center gap-2 rounded-md border border-line-strong px-4 text-body-sm font-medium text-ink hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none"
              >
                <LockKeyhole aria-hidden="true" className="size-4" />
                Open security
              </Link>
            </div>
            <Divider />
            <div className="flex flex-col gap-2">
              <h2 className="text-body font-semibold text-ink">Resolution Centre</h2>
              <p className="text-body-sm text-ink-muted">
                Something wrong with a job or an order? Open a case with photos and your chat
                attached. Most cases close in under 72 hours.
              </p>
              <Button
                variant="outline"
                size="md"
                leftIcon={<LifeBuoy strokeWidth={1.75} />}
                disabled
              >
                Open a case (needs the backend)
              </Button>
            </div>
            <Divider />
            <Button
              variant="destructive"
              size="md"
              leftIcon={<LogOut strokeWidth={1.75} />}
              onClick={() => void signOut().then(() => router.push("/"))}
              className="w-fit"
            >
              Sign out
            </Button>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
