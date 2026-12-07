"use client";

import { Popover, PopoverContent, PopoverTrigger, cn } from "@proximart/ui";
import { Check, FlaskConical } from "lucide-react";
import { useState } from "react";
import type { Role } from "@proximart/shared";
import { sessionUserPreview } from "@proximart/shared";
import { env } from "@/lib/env";
import { useSessionStore } from "@/stores/session-store";
import { track } from "@/lib/analytics";

const ROLES: Role[] = [
  "visitor",
  "customer",
  "professional",
  "vendor",
  "rental_owner",
  "space_owner",
  "business_owner",
  "admin",
];

/**
 * Dev-only role preview. Every later screen can be seen as a visitor, customer,
 * professional, vendor or admin without inventing fake logins. It is compiled
 * out of production builds (see the early return) and never renders for real
 * users.
 */
export function DevRoleSwitcher() {
  const [open, setOpen] = useState(false);
  const role = useSessionStore((state) => state.role);
  const setPreviewRole = useSessionStore((state) => state.setPreviewRole);

  if (!env.isDev) return null;

  return (
    <div className="fixed bottom-[calc(var(--tab-bar-height)+12px)] left-3 z-[65] md:bottom-4">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 text-caption font-medium text-ink-muted shadow-sm hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
          >
            <FlaskConical aria-hidden="true" className="size-3.5 text-brand" strokeWidth={1.75} />
            Dev · {sessionUserPreview[role].full_name.split(" ")[0]}
          </button>
        </PopoverTrigger>

        <PopoverContent align="start" side="top" className="w-64 p-2">
          <p className="px-2 py-1.5 text-caption font-medium tracking-wide text-ink-muted uppercase">
            Preview as
          </p>
          <ul className="flex flex-col">
            {ROLES.map((option) => (
              <li key={option}>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewRole(option);
                    track({ name: "role_preview_changed", role: option });
                    setOpen(false);
                  }}
                  className={cn(
                    "flex min-h-11 w-full items-start gap-2 rounded-sm px-2 py-1.5 text-left",
                    "hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none",
                  )}
                >
                  <span className="mt-0.5 w-4 shrink-0">
                    {option === role ? (
                      <Check aria-hidden="true" className="size-4 text-brand" strokeWidth={2} />
                    ) : null}
                  </span>
                  <span className="flex flex-col">
                    <span className="text-body-sm font-medium text-ink capitalize">{option}</span>
                    <span className="text-caption text-ink-muted">
                      {sessionUserPreview[option].blurb}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="border-t border-line px-2 pt-2 pb-1 text-caption text-ink-muted">
            Development only. Simulated session, no backend calls.
          </p>
        </PopoverContent>
      </Popover>
    </div>
  );
}
