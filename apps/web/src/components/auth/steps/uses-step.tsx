"use client";

import { Button, cn } from "@proximart/ui";
import {
  Building2,
  Camera,
  Check,
  Lock,
  Recycle,
  Search,
  ShoppingBag,
  Store,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { USE_CASE_LABELS, type UseCase } from "@proximart/shared";
import { asAuthError, completeSignUp } from "@/features/auth/queries";
import { onboardingHrefForUses } from "@/lib/onboarding";
import { useAuthFlowStore } from "@/stores/auth-flow-store";
import { useAuthFlow } from "../auth-context";
import { StepError, StepFrame } from "../step-frame";

const ICONS: Record<UseCase, LucideIcon> = {
  find: Search,
  offer_services: Wrench,
  sell_products: ShoppingBag,
  sell_used: Recycle,
  rent_out: Camera,
  list_space: Building2,
  list_business: Store,
  run_business: Lock,
};

const ORDER: UseCase[] = [
  "find",
  "offer_services",
  "sell_products",
  "sell_used",
  "rent_out",
  "list_space",
  "list_business",
];

/**
 * Step 5: what you came for.
 *
 * Multi-select, because people do more than one thing. "Find services and
 * products" is the reason the account exists, so it cannot be removed. Skipping
 * is allowed: nothing here blocks the action you were interrupted in.
 */
export function UsesStep() {
  const uses = useAuthFlowStore((state) => state.uses);
  const toggleUse = useAuthFlowStore((state) => state.toggleUse);
  const firstName = useAuthFlowStore((state) => state.firstName);
  const citySlug = useAuthFlowStore((state) => state.citySlug);
  const areaSlug = useAuthFlowStore((state) => state.areaSlug);
  const signUpToken = useAuthFlowStore((state) => state.signUpToken);
  const method = useAuthFlowStore((state) => state.method);
  const phone = useAuthFlowStore((state) => state.phone);
  const email = useAuthFlowStore((state) => state.email);
  const password = useAuthFlowStore((state) => state.password);
  const setState = useAuthFlowStore((state) => state.set);
  const { authenticated } = useAuthFlow();

  const [busy, setBusy] = useState<"finish" | "skip" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const finish = async (selected: UseCase[]) => {
    if (!signUpToken || !citySlug || !areaSlug) {
      setError("Something went missing on the way here. Start again and it will take a minute.");
      return;
    }
    setBusy(selected.length > 1 ? "finish" : "skip");
    setError(null);
    try {
      const session = await completeSignUp({
        sign_up_token: signUpToken,
        phone: method === "phone" ? phone : null,
        email: method === "email" ? email.trim().toLowerCase() : null,
        password: method === "email" ? password : null,
        profile: {
          first_name: firstName.trim(),
          city_slug: citySlug,
          area_slug: areaSlug,
          uses: selected,
        },
      });
      const storeHref = onboardingHrefForUses(selected);
      setState({ uses: selected, storeHref, storeSetupOffered: storeHref !== null });
      authenticated(session, "sign-up");
    } catch (caught) {
      setError(asAuthError(caught).message);
      setBusy(null);
    }
  };

  return (
    <StepFrame
      title="How will you use Proximart?"
      description="Pick everything that applies. This decides what your home screen shows first — not what you are allowed to do."
    >
      <ul className="flex flex-col gap-2">
        {ORDER.map((use) => {
          const Icon = ICONS[use];
          const selected = uses.includes(use);
          const locked = use === "find";
          return (
            <li key={use}>
              <button
                type="button"
                onClick={() => toggleUse(use)}
                aria-pressed={selected}
                disabled={locked}
                className={cn(
                  "flex w-full items-center gap-3 rounded-md border-2 px-3 py-2.5 text-left transition-colors duration-[var(--duration-fast)]",
                  "focus-visible:focus-ring focus-visible:outline-none",
                  selected ? "border-brand bg-teal-50" : "border-line bg-surface hover:border-line-strong",
                  locked && "cursor-default",
                )}
              >
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full",
                    selected ? "bg-brand text-white" : "bg-surface-muted text-ink-muted",
                  )}
                >
                  <Icon aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="flex items-center gap-1.5 text-body-sm font-medium text-ink">
                    {USE_CASE_LABELS[use].label}
                    {locked ? (
                      <Lock aria-hidden="true" className="size-3.5 text-ink-muted" strokeWidth={2} />
                    ) : null}
                  </span>
                  <span className="text-caption text-ink-muted">{USE_CASE_LABELS[use].description}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "ml-auto flex size-6 shrink-0 items-center justify-center rounded-full border",
                    selected ? "border-brand bg-brand text-white" : "border-line-strong text-transparent",
                  )}
                >
                  <Check className="size-3.5" strokeWidth={2.5} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <StepError message={error} />

      <div className="flex flex-col gap-1">
        <Button
          size="lg"
          fullWidth
          isLoading={busy === "finish"}
          loadingText="Creating your account…"
          onClick={() => void finish(uses)}
          disabled={busy !== null}
        >
          Continue
        </Button>
        <button
          type="button"
          onClick={() => void finish(["find"])}
          disabled={busy !== null}
          className="inline-flex min-h-11 items-center justify-center rounded-sm text-body-sm font-medium text-ink-muted underline underline-offset-2 hover:text-ink focus-visible:focus-ring focus-visible:outline-none disabled:opacity-60"
        >
          {busy === "skip" ? "Creating your account…" : "Skip for now"}
        </button>
      </div>

      <p className="text-caption text-ink-muted">
        You can change all of this later in Account → Profile. Nothing is locked in.
      </p>
    </StepFrame>
  );
}
