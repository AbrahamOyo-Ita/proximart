"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export const Drawer = DialogPrimitive.Root;
export const DrawerTrigger = DialogPrimitive.Trigger;
export const DrawerClose = DialogPrimitive.Close;

export type DrawerContentProps = {
  children: ReactNode;
  side?: "left" | "right";
  title: string;
  className?: string;
  footer?: ReactNode;
};

/**
 * Navigation drawer (the mobile/tablet equivalent of the left rail). Always
 * labelled, traps focus, closes on Escape and on overlay click via Radix.
 */
export function DrawerContent({
  children,
  side = "left",
  title,
  className,
  footer,
}: DrawerContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <DialogPrimitive.Content
        className={cn(
          "fixed top-0 z-50 flex h-dvh w-[min(320px,86vw)] flex-col bg-surface shadow-md focus-visible:outline-none",
          side === "left"
            ? "left-0 border-r border-line data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:animate-in data-[state=open]:slide-in-from-left"
            : "right-0 border-l border-line data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:animate-in data-[state=open]:slide-in-from-right",
          className,
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <DialogPrimitive.Title className="text-body font-semibold text-ink">
            {title}
          </DialogPrimitive.Title>
          <DialogPrimitive.Close
            aria-label="Close menu"
            className="flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
          >
            <X aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </DialogPrimitive.Close>
        </div>
        <div className="flex-1 overflow-y-auto py-2">{children}</div>
        {footer ? <div className="border-t border-line p-4">{footer}</div> : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
