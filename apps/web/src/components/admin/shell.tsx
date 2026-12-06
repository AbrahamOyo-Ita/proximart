"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Badge,
  Button,
  DemoBadge,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  IconButton,
  Select,
  Sheet,
  SheetContent,
  cn,
} from "@proximart/ui";
import {
  ChevronDown,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { STAFF_ROLE_LABELS, STAFF_ROLES, type AdminCity, type StaffRole } from "@proximart/shared";
import { useAdminStore } from "@/stores/admin-store";
import { useCurrentStaff, usePermissions } from "@/features/admin/queries";
import { ADMIN_NAV } from "./nav";
import { GlobalSearch } from "./global-search";

const CITY_OPTIONS = [
  { value: "all", label: "All cities" },
  { value: "calabar", label: "Calabar" },
  { value: "uyo", label: "Uyo" },
];

function NavGroups({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { allows } = usePermissions();

  return (
    <nav aria-label="Admin sections" className="flex flex-col gap-4 pb-6">
      {ADMIN_NAV.map((group) => {
        const items = group.items.filter((item) => allows(item.permission));
        if (items.length === 0) return null;
        return (
          <div key={group.label}>
            {collapsed ? (
              <div className="mx-2 mb-1 border-t border-line" aria-hidden="true" />
            ) : (
              <p className="px-3 pb-1 text-[10px] font-semibold tracking-widest text-ink-muted uppercase">
                {group.label}
              </p>
            )}
            <ul className="flex flex-col gap-0.5">
              {items.map((item) => {
                const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "flex h-9 items-center gap-2.5 rounded-md pr-2 pl-2.5 text-[13px] font-medium",
                        "focus-visible:focus-ring focus-visible:outline-none",
                        active ? "bg-teal-50 text-brand" : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                        collapsed && "justify-center px-0",
                      )}
                    >
                      <Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
                      {collapsed ? null : <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function CityFilter() {
  const city = useAdminStore((state) => state.city);
  const setCity = useAdminStore((state) => state.setCity);
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="admin-city-filter" className="sr-only">
        City filter
      </label>
      <Select
        id="admin-city-filter"
        size="sm"
        options={CITY_OPTIONS}
        value={city ?? "all"}
        onValueChange={(next) => setCity(next === "all" ? null : (next as AdminCity))}
        className="h-9"
        containerClassName="w-[132px]"
      />
    </div>
  );
}

function RoleSwitcher() {
  const staffRole = useAdminStore((state) => state.staffRole);
  const setStaffRole = useAdminStore((state) => state.setStaffRole);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<StaffRole>(staffRole);
  const staff = useCurrentStaff();

  return (
    <>
      <button
        type="button"
        data-testid="role-switcher"
        onClick={() => {
          setDraft(staffRole);
          setOpen(true);
        }}
        className="flex h-9 items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-left hover:border-line-strong focus-visible:focus-ring focus-visible:outline-none"
      >
        <Badge tone="brand">{STAFF_ROLE_LABELS[staffRole]}</Badge>
        <span className="hidden max-w-[140px] truncate text-[12px] text-ink-muted sm:block">
          {staff?.name ?? "Staff"}
        </span>
        <ChevronDown aria-hidden="true" className="size-3.5 text-ink-muted" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="sm" aria-describedby="role-switch-help">
          <DialogHeader>
            <h2 className="text-h3 font-semibold text-ink">Preview as a staff role</h2>
            <p id="role-switch-help" className="text-body-sm text-ink-muted">
              Development control, not a real login. It changes which actions the console offers, exactly as the
              permission table says.
            </p>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-1.5">
            {STAFF_ROLES.map((role) => (
              <label
                key={role}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3",
                  draft === role ? "border-brand bg-teal-50" : "border-line hover:bg-surface-muted",
                )}
              >
                <input
                  type="radio"
                  name="staff-role"
                  value={role}
                  checked={draft === role}
                  onChange={() => setDraft(role)}
                  className="size-4 accent-[var(--color-brand)]"
                />
                <span className="text-body-sm font-medium text-ink">{STAFF_ROLE_LABELS[role]}</span>
              </label>
            ))}
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setStaffRole(draft);
                setOpen(false);
              }}
            >
              Use this role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function MfaIndicator() {
  const staff = useCurrentStaff();
  if (!staff) return null;
  return staff.mfa_enabled ? (
    <Badge tone="success" icon={<ShieldCheck aria-hidden="true" className="size-3.5" />}>
      MFA on
    </Badge>
  ) : (
    <Badge tone="danger" icon={<ShieldAlert aria-hidden="true" className="size-3.5" />}>
      MFA off
    </Badge>
  );
}

function TopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const staff = useCurrentStaff();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="flex h-14 items-center gap-2 px-3 md:px-4">
        <IconButton
          aria-label="Open navigation"
          size="sm"
          variant="ghost"
          className="lg:hidden"
          onClick={onOpenMenu}
          icon={Menu}
        />
        <div className="min-w-0 pl-1">
          <p className="text-[10px] font-semibold tracking-widest text-ink-muted uppercase">Proximart staff</p>
          <p className="truncate text-[13px] font-semibold text-ink">Operations console</p>
        </div>

        <div className="mx-auto min-w-0 flex-1 max-w-md px-2">
          <GlobalSearch />
        </div>

        <div className="flex items-center gap-2">
          <DemoBadge className="hidden xl:inline-flex" />
          <div className="hidden md:block">
            <CityFilter />
          </div>
          <div className="hidden sm:block">
            <MfaIndicator />
          </div>
          <RoleSwitcher />
          <Link
            href="/home"
            aria-label={`Back to the customer app${staff ? ` as ${staff.name}` : ""}`}
            className="hidden size-11 items-center justify-center rounded-md text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:focus-ring focus-visible:outline-none md:inline-flex"
          >
            <LogOut aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </Link>
        </div>
      </div>
      <div className="flex items-center gap-2 border-t border-line px-3 py-1.5 md:hidden">
        <CityFilter />
        <MfaIndicator />
      </div>
    </header>
  );
}

function MfaNotice() {
  const staff = useCurrentStaff();
  if (!staff || staff.mfa_enabled) return null;
  return (
    <div className="mb-3 flex items-start gap-2 rounded-md border border-warning bg-warning-soft px-3 py-2 text-[12px] text-warning-ink">
      <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <p>
        <strong className="font-semibold">{staff.name} has not enrolled MFA.</strong> Sensitive actions are blocked in
        the real product until enrolment; this preview still shows the role&apos;s controls.
      </p>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  return (
    <div className="admin-console flex min-h-dvh bg-canvas">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-brand px-3 py-2 text-body-sm font-medium text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface lg:flex",
          collapsed ? "w-16" : "w-[232px]",
        )}
      >
        <div className={cn("flex h-14 items-center border-b border-line", collapsed ? "justify-center" : "px-3")}>
          <Link href="/admin" className="flex items-center gap-2" aria-label="Proximart admin dashboard">
            <span className="flex size-7 items-center justify-center rounded-md bg-brand text-[12px] font-bold text-white">
              pm
            </span>
            {collapsed ? null : (
              <span className="text-[13px] font-semibold text-ink">
                Proximart <span className="text-ink-muted">admin</span>
              </span>
            )}
          </Link>
        </div>

        <div className={cn("flex-1 overflow-y-auto py-3", collapsed ? "px-1" : "px-2")}>
          <NavGroups collapsed={collapsed} />
        </div>

        <div className="flex items-center justify-between border-t border-line p-2">
          {collapsed ? null : (
            <Link href="/home" className="px-1 text-[11px] text-ink-muted hover:text-ink">
              Customer app
            </Link>
          )}
          <IconButton
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            size="sm"
            variant="ghost"
            onClick={() => setCollapsed((value) => !value)}
icon={collapsed ? PanelLeftOpen : PanelLeftClose}
          />
        </div>
      </aside>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" title="Admin sections" description="Every section this role can open" hideHandle>
          <div className="px-2 pt-2">
            <NavGroups collapsed={false} onNavigate={() => setDrawerOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenMenu={() => setDrawerOpen(true)} />
        <main id="main" className="min-w-0 flex-1 px-3 py-4 md:px-5 md:py-5">
          <p className="mb-3 rounded-md border border-line bg-surface px-3 py-1.5 text-[11px] text-ink-muted">
            <span className="font-semibold text-ink">Demo data.</span> Actions change a local mock store and write to the
            mock audit log. No message, payout or refund leaves this browser.
          </p>
          <MfaNotice />
          {children}
        </main>
      </div>
    </div>
  );
}
