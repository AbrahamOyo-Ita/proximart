"use client";

import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  Input,
  OTPInput,
  PasswordInput,
  ProgressBar,
  cn,
  toast,
} from "@proximart/ui";
import { Fingerprint, KeyRound, Laptop, LogOut, MonitorSmartphone, Smartphone, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  asAuthError,
  confirmPhoneChange,
  startPhoneChange,
  useChangePassword,
  useDeviceSessions,
  usePasskeys,
  useRemovePasskey,
  useRevokeOtherSessions,
  useRevokeSession,
  useSignOut,
} from "@/features/auth/queries";
import { formatDate } from "@/lib/dates";
import { useSessionStore } from "@/stores/session-store";
import { useRouter } from "next/navigation";

/**
 * Account → Security.
 *
 * Four questions, in the order people ask them: where am I signed in, how do I
 * change my password, how do I change my number, and what can open this account
 * without a password. Every destructive action confirms first, in words.
 */
export function SecurityScreen() {
  const sessions = useDeviceSessions();
  const passkeys = usePasskeys();
  const revoke = useRevokeSession();
  const revokeOthers = useRevokeOtherSessions();
  const removePasskey = useRemovePasskey();
  const changePassword = useChangePassword();
  const signOut = useSignOut();
  const router = useRouter();
  const user = useSessionStore((state) => state.user);

  const [confirmOthers, setConfirmOthers] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [phoneStage, setPhoneStage] = useState<"idle" | "sent">("idle");
  const [newPhone, setNewPhone] = useState("");
  const [phoneChallenge, setPhoneChallenge] = useState<string | null>(null);
  const [phoneCode, setPhoneCode] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const submitPassword = async () => {
    if (newPassword.length < 8 || !/\d/.test(newPassword) || !/[A-Za-z]/.test(newPassword)) {
      setPasswordError("Use at least 8 characters with a number and a letter.");
      return;
    }
    setPasswordError(null);
    try {
      await changePassword.mutateAsync({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password changed", {
        description: "Other devices stay signed in. Sign them out below if you want them gone.",
      });
    } catch (caught) {
      setPasswordError(asAuthError(caught).message);
    }
  };

  const sendPhoneCode = async () => {
    setPhoneError(null);
    const digits = newPhone.replace(/\D/g, "");
    if (digits.length !== 11) {
      setPhoneError("Enter an 11-digit Nigerian number, for example 0803 123 4567.");
      return;
    }
    try {
      const challenge = await startPhoneChange(digits);
      setPhoneChallenge(challenge.id);
      setPhoneStage("sent");
    } catch (caught) {
      setPhoneError(asAuthError(caught).message);
    }
  };

  const submitPhoneCode = async (code: string) => {
    if (!phoneChallenge) return;
    try {
      await confirmPhoneChange(phoneChallenge, code);
      setPhoneStage("idle");
      setNewPhone("");
      setPhoneCode("");
      setPhoneChallenge(null);
      toast.success("Number updated", { description: "That is the number we will text from now on." });
    } catch (caught) {
      setPhoneCode("");
      setPhoneError(asAuthError(caught).message);
    }
  };

  return (
    <div className="pm-container flex flex-col gap-5 py-5 pb-16">
      <nav aria-label="Breadcrumb" className="text-body-sm text-ink-muted">
        <Link href="/account" className="rounded-sm hover:text-ink focus-visible:focus-ring focus-visible:outline-none">
          Account
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="text-ink">Security</span>
      </nav>

      <header className="flex flex-col gap-1">
        <h1 className="text-h2 font-semibold text-ink">Security</h1>
        <p className="text-body-sm text-ink-muted">
          Everything that can get into this account, and how to close a door.
        </p>
      </header>

      {/* ---------------------------------------------------------------- */}
      <Card className="flex flex-col gap-4">
        <SectionHeading
          icon={<MonitorSmartphone className="size-4" />}
          title="Where you are signed in"
          description="Sessions expire after 30 days of no use."
        />

        {sessions.isPending ? (
          <div className="flex flex-col gap-2" aria-busy="true">
            <ProgressBar value={0} indeterminate size="sm" hideValue />
            <p className="text-caption text-ink-muted">Checking your devices…</p>
          </div>
        ) : sessions.isError ? (
          <ErrorRow
            message="We could not load your devices. Nothing has changed — try again."
            onRetry={() => void sessions.refetch()}
          />
        ) : sessions.data && sessions.data.length > 0 ? (
          <>
            <ul className="flex flex-col divide-y divide-line">
              {sessions.data.map((session) => (
                <li key={session.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink-muted">
                    {session.device.toLowerCase().includes("phone") ? (
                      <Smartphone aria-hidden="true" className="size-4" />
                    ) : (
                      <Laptop aria-hidden="true" className="size-4" />
                    )}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="flex flex-wrap items-center gap-2 text-body-sm font-medium text-ink">
                      {session.device}
                      {session.current ? (
                        <Badge tone="brand" size="sm">
                          This device
                        </Badge>
                      ) : null}
                    </p>
                    <p className="text-caption text-ink-muted">
                      {session.browser} · {session.city} · last active{" "}
                      {formatDate(session.last_active_at)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    isLoading={revoke.isPending && revoke.variables === session.id}
                    loadingText="Signing out…"
                    onClick={() => {
                      if (session.current) {
                        void signOut().then(() => router.push("/sign-in"));
                        return;
                      }
                      revoke.mutate(session.id, {
                        onSuccess: () => toast.success("Signed out", { description: `${session.device} can no longer open this account.` }),
                      });
                    }}
                  >
                    Sign out
                  </Button>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmOthers(true)}
                disabled={sessions.data.filter((session) => !session.current).length === 0}
                leftIcon={<LogOut aria-hidden="true" className="size-4" />}
              >
                Sign out all other devices
              </Button>
              <p className="text-caption text-ink-muted">
                {sessions.data.filter((session) => !session.current).length === 0
                  ? "Only this device is signed in."
                  : "Does not affect this device."}
              </p>
            </div>
          </>
        ) : (
          <EmptyState
            body="No other devices. If you see one you do not recognise later, sign it out here."
            title="Just this device"
          />
        )}
      </Card>

      {/* ---------------------------------------------------------------- */}
      <Card className="flex flex-col gap-4">
        <SectionHeading
          icon={<KeyRound className="size-4" />}
          title="Password"
          description="Changing it does not sign other devices out — do that above if you are worried."
        />
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void submitPassword();
          }}
          className="flex flex-col gap-3"
        >
          <PasswordInput
            label="Current password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
          />
          <PasswordInput
            label="New password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
              setPasswordError(null);
            }}
            showStrength
            error={passwordError}
            hint="Eight characters, a number and a letter."
          />
          <Button
            type="submit"
            className="self-start"
            isLoading={changePassword.isPending}
            loadingText="Saving…"
            disabled={!currentPassword || !newPassword}
          >
            Change password
          </Button>
        </form>
      </Card>

      {/* ---------------------------------------------------------------- */}
      <Card className="flex flex-col gap-4">
        <SectionHeading
          icon={<Smartphone className="size-4" />}
          title="Phone number"
          description={`You sign in with ${user?.phone ? maskPhone(user.phone) : "your phone"}. A new number needs a fresh code.`}
        />

        {phoneStage === "idle" ? (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void sendPhoneCode();
            }}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <Input
                label="New number"
                inputMode="tel"
                placeholder="0803 123 4567"
                value={newPhone}
                onChange={(event) => {
                  setNewPhone(event.target.value);
                  setPhoneError(null);
                }}
                error={phoneError}
              />
            </div>
            <Button type="submit" className="sm:mb-0">
              Send code
            </Button>
          </form>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-body-sm text-ink">
              We sent a code to {newPhone}. Enter it to finish.
            </p>
            <OTPInput
              value={phoneCode}
              onChange={(next) => {
                setPhoneCode(next);
                setPhoneError(null);
              }}
              onComplete={(code) => void submitPhoneCode(code)}
              error={phoneError}
              groupLabel="Code to confirm your new number"
              autoFocus
            />
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setPhoneStage("idle");
                  setPhoneCode("");
                  setPhoneError(null);
                }}
              >
                Cancel
              </Button>
              <Button size="sm" disabled={phoneCode.length !== 6} onClick={() => void submitPhoneCode(phoneCode)}>
                Confirm number
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* ---------------------------------------------------------------- */}
      <Card className="flex flex-col gap-4">
        <SectionHeading
          icon={<Fingerprint className="size-4" />}
          title="Passkeys"
          description="A fingerprint or face instead of a code. Each one is tied to a device."
        />

        {passkeys.isPending ? (
          <ProgressBar value={0} indeterminate size="sm" hideValue />
        ) : passkeys.data && passkeys.data.length > 0 ? (
          <ul className="flex flex-col divide-y divide-line">
            {passkeys.data.map((passkey) => (
              <li key={passkey.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="text-body-sm font-medium text-ink">{passkey.label}</p>
                  <p className="text-caption text-ink-muted">
                    Added {formatDate(passkey.created_at)}
                    {passkey.last_used_at ? ` · last used ${formatDate(passkey.last_used_at)}` : " · never used"}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  isLoading={removePasskey.isPending && removePasskey.variables === passkey.id}
                  loadingText="Removing…"
                  onClick={() =>
                    removePasskey.mutate(passkey.id, {
                      onSuccess: () =>
                        toast.success("Passkey removed", {
                          description: "You can still sign in with your phone number.",
                        }),
                    })
                  }
                  leftIcon={<Trash2 aria-hidden="true" className="size-4" />}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No passkeys yet"
            body="You can add one the next time you sign in — the button appears only on devices that support it."
          />
        )}
      </Card>

      <Dialog open={confirmOthers} onOpenChange={setConfirmOthers}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Sign out the other devices?</DialogTitle>
            <DialogDescription>
              Every other phone and browser will need a fresh code to get back in. This device stays
              signed in.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmOthers(false)}>
              Keep them signed in
            </Button>
            <Button
              isLoading={revokeOthers.isPending}
              loadingText="Signing out…"
              onClick={() =>
                revokeOthers.mutate(undefined, {
                  onSuccess: () => {
                    setConfirmOthers(false);
                    toast.success("Done", { description: "Every other device is signed out." });
                  },
                })
              }
            >
              Sign them out
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SectionHeading({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-brand">
        {icon}
      </span>
      <div className="flex flex-col gap-0.5">
        <h2 className="text-title font-semibold text-ink">{title}</h2>
        <p className="text-caption text-ink-muted">{description}</p>
      </div>
    </div>
  );
}

function ErrorRow({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className={cn("flex flex-col gap-2 rounded-md border border-danger/30 bg-danger-soft p-3")}>
      <p role="alert" className="text-body-sm text-danger-ink">
        {message}
      </p>
      <Button variant="outline" size="sm" onClick={onRetry} className="self-start">
        Try again
      </Button>
    </div>
  );
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return phone;
  return `${digits.slice(0, 4)} *** ${digits.slice(-4)}`;
}
