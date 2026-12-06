"use client";

import {
  LinkProvider,
  OfflineBanner,
  Toaster,
  TooltipProvider,
  useOnlineStatus,
} from "@proximart/ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { RepoError } from "@proximart/shared";
import { useSessionHydration } from "@/features/auth/queries";
import dynamic from "next/dynamic";

/* Both panels are useless until someone clicks, so neither is in the first
   load. They stream in on demand, already mounted once for the whole app. */
const AuthSheet = dynamic(
  () => import("@/components/auth/auth-sheet").then((mod) => mod.AuthSheet),
  { ssr: false },
);
const CartDrawer = dynamic(
  () => import("@/components/cart/cart-drawer").then((mod) => mod.CartDrawer),
  { ssr: false },
);

/**
 * One provider stack for the whole app, in the order that matters:
 * Query (server state) → Motion (reduced motion) → Tooltip → Link renderer →
 * Toaster → offline banner.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // The mock API is chatty and 3% flaky by design; two retries with
            // backoff is enough to ride out a blip without hiding real errors.
            retry: (failureCount, error) => {
              if (error instanceof RepoError && !error.retryable) return false;
              return failureCount < 2;
            },
            staleTime: 30_000,
            gcTime: 10 * 60_000,
            refetchOnWindowFocus: false,
          },
          mutations: { retry: 0 },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <TooltipProvider delayDuration={250} skipDelayDuration={300}>
          <LinkProvider
            renderLink={({ href, className, children: linkChildren, ...rest }) => (
              <Link
                href={href}
                className={className}
                aria-label={rest["aria-label"]}
                prefetch={rest.prefetch ?? false}
              >
                {linkChildren}
              </Link>
            )}
          >
            {children}
            {/* Mounted once for the whole app. Both portal their content only
                when opened, so they cost nothing until someone uses them. */}
            <SessionHydrator />
            <AuthSheet />
            <CartDrawer />
            <AppOfflineBanner />
            <Toaster />
          </LinkProvider>
        </TooltipProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}

/** Restores the persisted session once, before anything asks who is looking. */
function SessionHydrator() {
  useSessionHydration();
  return null;
}

function AppOfflineBanner() {
  const isOnline = useOnlineStatus();
  return <OfflineBanner isOffline={!isOnline} position="top" />;
}
