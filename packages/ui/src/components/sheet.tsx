"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { motion, type PanInfo } from "motion/react";
import { X } from "lucide-react";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { useReducedMotion } from "../lib/use-reduced-motion";

export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

const SheetContext = createContext<{ close: () => void }>({ close: () => undefined });

/** Root keeps the open state so the swipe gesture can close the sheet. */
export function Sheet({
  open,
  defaultOpen = false,
  onOpenChange,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = open ?? internalOpen;
  const value = useMemo(
    () => ({
      close: () => {
        setInternalOpen(false);
        onOpenChange?.(false);
      },
    }),
    [onOpenChange],
  );

  return (
    <SheetContext.Provider value={value}>
      <DialogPrimitive.Root
        open={isOpen}
        onOpenChange={(next) => {
          setInternalOpen(next);
          onOpenChange?.(next);
        }}
      >
        {children}
      </DialogPrimitive.Root>
    </SheetContext.Provider>
  );
}

export type SheetSide = "bottom" | "right" | "left";

export type SheetContentProps = {
  children: ReactNode;
  side?: SheetSide;
  className?: string;
  title: string;
  description?: string;
  hideClose?: boolean;
  /** Swipe-to-dismiss gesture on the bottom sheet (phones only, by design). */
  swipeToDismiss?: boolean;
  /** The grab handle. Hidden when the same component is a centred dialog. */
  hideHandle?: boolean;
};

/**
 * Bottom sheet on phones, side panel on tablets and up. The bottom variant is
 * draggable: pulling down past 96px (or flicking) closes it. The handle is a
 * large tap target and motion is switched off under prefers-reduced-motion.
 */
export function SheetContent({
  children,
  side = "bottom",
  className,
  title,
  description,
  hideClose,
  swipeToDismiss = true,
  hideHandle = false,
}: SheetContentProps) {
  const reduceMotion = useReducedMotion();
  const { close } = useContext(SheetContext);

  const handleDragEnd = (_event: unknown, info: PanInfo) => {
    if (info.offset.y > 96 || info.velocity.y > 600) close();
  };

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <DialogPrimitive.Content
        className={cn(
          "fixed z-50 flex flex-col border-line bg-surface shadow-md focus-visible:outline-none",
          side === "bottom" &&
            "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-xl border-t data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom",
          side === "right" &&
            "top-0 right-0 h-dvh w-[min(440px,100vw)] border-l data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:animate-in data-[state=open]:slide-in-from-right",
          side === "left" &&
            "top-0 left-0 h-dvh w-[min(360px,90vw)] border-r data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:animate-in data-[state=open]:slide-in-from-left",
          className,
        )}
        asChild
      >
        <motion.div
          drag={side === "bottom" && swipeToDismiss && !reduceMotion ? "y" : false}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.5 }}
          onDragEnd={handleDragEnd}
          animate={{ y: 0 }}
          transition={
            reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 40 }
          }
        >
          {side === "bottom" && !hideHandle ? (
            <div
              aria-hidden="true"
              className="flex h-6 shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
            >
              <span className="h-1.5 w-10 rounded-full bg-line-strong" />
            </div>
          ) : null}

          <div className="flex items-start justify-between gap-4 px-5 pt-1 pb-3">
            <div className="flex flex-col gap-1">
              <DialogPrimitive.Title className="text-title font-semibold text-ink">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="text-body-sm text-ink-muted">
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            {hideClose ? null : (
              <DialogPrimitive.Close
                aria-label="Close sheet"
                className="-mt-1 -mr-1 flex size-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
              >
                <X aria-hidden="true" className="size-5" strokeWidth={1.75} />
              </DialogPrimitive.Close>
            )}
          </div>

          <div className="overflow-y-auto overscroll-contain px-5 pb-[max(20px,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </motion.div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
