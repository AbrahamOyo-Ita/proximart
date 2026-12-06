"use client";

import { AnimatePresence, motion } from "motion/react";
import { CloudOff } from "lucide-react";
import { cn } from "../lib/cn";
import { useReducedMotion } from "../lib/use-reduced-motion";
import { transitionFast } from "../lib/motion";

export type OfflineBannerProps = {
  isOffline: boolean;
  className?: string;
  /** Bottom placement sits above the phone tab bar. */
  position?: "top" | "bottom";
  onRetry?: () => void;
};

/**
 * Driven by navigator.onLine (see useOnlineStatus). It never blocks the page:
 * cached and already-loaded content stays usable, which is the whole point of
 * the PWA. Announced once via role="status".
 */
export function OfflineBanner({
  isOffline,
  className,
  position = "top",
  onRetry,
}: OfflineBannerProps) {
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      {isOffline ? (
        <motion.div
          key="offline-banner"
          role="status"
          aria-live="polite"
          initial={reduceMotion ? false : { y: position === "top" ? -16 : 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { y: position === "top" ? -16 : 16, opacity: 0 }}
          transition={reduceMotion ? { duration: 0 } : transitionFast}
          className={cn(
            "fixed inset-x-0 z-[70] flex justify-center px-3",
            position === "top" ? "top-2" : "bottom-[calc(var(--tab-bar-height)+12px)] md:bottom-4",
            className,
          )}
        >
          <div className="flex w-full max-w-[520px] items-center gap-2.5 rounded-md bg-ink px-3 py-2.5 text-white shadow-md">
            <CloudOff
              aria-hidden="true"
              className="size-4 shrink-0 text-lime-300"
              strokeWidth={1.75}
            />
            <p className="flex-1 text-body-sm text-white/90">
              You are offline. Showing what is already saved.
            </p>
            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="shrink-0 rounded-sm px-2 py-1 text-body-sm font-medium text-lime-300 hover:bg-white/10"
              >
                Retry
              </button>
            ) : null}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
