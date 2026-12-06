"use client";

import {
  Button,
  ErrorState,
  OfflineBanner,
  Skeleton,
  cn,
  useOnlineStatus,
} from "@proximart/ui";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { WORKSPACES, type PlanState, type WorkspaceRole } from "@proximart/shared";
import { useWorkspaceOverview } from "@/features/workspace/queries";
import { AvailabilityToggle } from "./availability-toggle";
import { RoleSwitcher } from "./role-switcher";
import { UpgradeSheet } from "./upgrade-sheet";
import { WORKSPACE_TABS, tabHref } from "./nav";

type SellerRole = Exclude<WorkspaceRole, "customer">;

/**
 * The frame every seller tool shares.
 *
 * One header, one availability control, one set of tabs. The thing that changes
 * between roles is the work, not the furniture — that is what makes a vendor who
 * opens the professional workspace still know where they are.
 */
export function WorkspaceShell({
  role,
  tab,
  children,
}: {
  role: SellerRole;
  tab: string;
  children: ReactNode;
}) {
  const overview = useWorkspaceOverview(role);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const online = useOnlineStatus();
  const workspace = WORKSPACES[role];
  const tabs = WORKSPACE_TABS[role];

  if (overview.isPending) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-5 sm:px-6">
        <Skeleton className="h-16 w-full rounded-lg" />
        <Skeleton className="h-11 w-full rounded-md" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
    );
  }

  if (overview.isError) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <ErrorState
          title={`Your ${workspace.label.toLowerCase()} workspace did not load`}
          description="Nothing is lost. Check your connection and try again."
          onRetry={() => void overview.refetch()}
          isRetrying={overview.isFetching}
        />
      </div>
    );
  }

  const data = overview.data;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6">
      <OfflineBanner isOffline={!online} />

      <header className="flex flex-col gap-3 pt-1 pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-caption font-medium tracking-wide text-ink-muted uppercase">
              {workspace.label} workspace
            </p>
            <h1 className="text-h2 font-semibold text-ink">Hello, {data.name}</h1>
            <p className="text-body-sm text-ink-muted">
              <Link href={data.public_path} className="text-brand hover:underline">
                View your public page
              </Link>{" "}
              · {data.plan.tiers.find((tier) => tier.id === data.plan.tier)?.name} plan
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-72">
            <div className="md:hidden">
              <RoleSwitcher />
            </div>
            <AvailabilityToggle role={role} value={data.accepting_new_work} />
          </div>
        </div>
      </header>

      <nav aria-label={`${workspace.label} sections`} className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex w-max gap-1 border-b border-line pb-1">
          {tabs.map((entry) => {
            const active = entry.key === tab;
            return (
              <li key={entry.key}>
                <Link
                  href={tabHref(role, entry.key)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center rounded-t-md px-3 text-body-sm font-medium whitespace-nowrap",
                    "focus-visible:focus-ring focus-visible:outline-none",
                    active
                      ? "bg-surface text-brand shadow-[inset_0_-2px_0_var(--color-brand)]"
                      : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                  )}
                >
                  {entry.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="pt-4">{children}</div>

      <UpgradeSheet
        role={role}
        plan={data.plan}
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
      />
      <PlanBanner plan={data.plan} onUpgrade={() => setUpgradeOpen(true)} />
      <div className="h-8" />
    </div>
  );
}

function PlanBanner({
  plan,
  onUpgrade,
}: {
  plan: PlanState;
  onUpgrade: () => void;
}) {
  const blocked = plan.usage.filter((bar) => bar.limit !== null && bar.used >= bar.limit);
  if (blocked.length === 0) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-warning/40 bg-warning-soft p-3">
      <p className="flex-1 text-body-sm text-warning-ink">
        {blocked
          .map((bar) => `${bar.label.toLowerCase()} is at ${bar.used} of ${bar.limit ?? 0}`)
          .join(" · ")}
        . Upgrade to keep going.
      </p>
      <Button size="sm" variant="outline" onClick={onUpgrade}>
        Compare plans
      </Button>
    </div>
  );
}
