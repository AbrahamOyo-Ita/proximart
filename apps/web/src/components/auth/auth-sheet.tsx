"use client";

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Sheet,
  SheetContent,
} from "@proximart/ui";
import { Lock, Wrench } from "lucide-react";
import { useCallback } from "react";
import { useIsDesktop } from "@/hooks/use-media-query";
import { dropQueuedAction } from "@/hooks/use-require-auth";
import { useAuthIntentStore } from "@/stores/auth-intent-store";
import { useAuthFlowStore } from "@/stores/auth-flow-store";
import { AuthFlow, flowHeadline } from "./auth-flow";

/**
 * AuthSheet — the gate every protected action passes through.
 *
 * Bottom sheet with a grab handle on phones; a 440px centred dialog from 640px
 * up. Both render the same <AuthFlow>, so there is one place to fix a step and
 * one place to change how a session is handed back to the page underneath.
 */
export function AuthSheet() {
  const open = useAuthIntentStore((state) => state.open);
  const intent = useAuthIntentStore((state) => state.intent);
  const closeSheet = useAuthIntentStore((state) => state.closeSheet);
  const mode = useAuthFlowStore((state) => state.mode);
  const isDesktop = useIsDesktop();

  const closeAuth = useCallback(() => {
    dropQueuedAction();
    // Keep the draft answers; start the next attempt at the first step.
    useAuthFlowStore.getState().go({ mode: "sign-up", signUp: "method", signIn: "method" });
    closeSheet();
  }, [closeSheet]);

  const headline = flowHeadline(mode, intent);
  const description =
    mode === "sign-up"
      ? "About a minute. One code, one name, and you are back where you were."
      : "Pick up where you left off — saved items, bookings, bills.";

  const body = (
    <div className="flex flex-col gap-4">
      {intent ? (
        <div className="flex items-center gap-3 rounded-md border border-line bg-surface-muted p-2.5">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface text-brand"
          >
            {intent.targetId ? (
              <Wrench className="size-4.5" strokeWidth={1.75} />
            ) : (
              <Lock className="size-4.5" strokeWidth={1.75} />
            )}
          </span>
          <p className="text-caption text-ink-muted">
            Nothing is lost if you stop: we keep your place and finish this the moment you are in.
          </p>
        </div>
      ) : null}

      <AuthFlow surface="sheet" onClose={closeAuth} />
    </div>
  );

  if (isDesktop) {
    return (
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) closeAuth();
        }}
      >
        <DialogContent size="sm" className="sm:max-w-[440px]" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle className="text-pretty pr-2">{headline}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <DialogBody className="pb-6">{body}</DialogBody>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) closeAuth();
      }}
    >
      <SheetContent title={headline} description={description}>
        <div className="pb-4">{body}</div>
      </SheetContent>
    </Sheet>
  );
}
