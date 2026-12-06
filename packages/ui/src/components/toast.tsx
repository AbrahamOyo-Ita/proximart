"use client";

import { Toaster as SonnerToaster, toast } from "sonner";

export { toast };

/**
 * Sonner, themed with Proximart tokens instead of its defaults: 12px radius,
 * soft shadow, ink text on surface, status colour on the icon only.
 */
export function Toaster({
  position = "bottom-center",
}: {
  position?: "top-center" | "bottom-center" | "bottom-right" | "top-right";
}) {
  return (
    <SonnerToaster
      position={position}
      offset={16}
      mobileOffset={16}
      closeButton
      richColors={false}
      toastOptions={{
        unstyled: false,
        classNames: {
          toast:
            "!rounded-md !border !border-line !bg-surface !text-ink !shadow-md !font-sans !text-body-sm !gap-3 !px-4 !py-3",
          title: "!font-medium !text-ink",
          description: "!text-ink-muted !text-body-sm",
          actionButton: "!bg-brand !text-white !rounded-sm !text-body-sm !h-8",
          cancelButton: "!bg-surface-muted !text-ink !rounded-sm !text-body-sm !h-8",
          closeButton: "!bg-surface !border-line !text-ink-muted",
          success: "!text-ink [&_[data-icon]]:!text-success",
          error: "!text-ink [&_[data-icon]]:!text-danger",
          warning: "!text-ink [&_[data-icon]]:!text-warning",
          info: "!text-ink [&_[data-icon]]:!text-info",
          loading: "!text-ink",
        },
      }}
    />
  );
}

/** Named helpers so product code never invents its own toast copy pattern. */
export const notify = {
  success: (message: string, description?: string) => toast.success(message, { description }),
  error: (message: string, description?: string) => toast.error(message, { description }),
  info: (message: string, description?: string) => toast(message, { description }),
  warning: (message: string, description?: string) => toast.warning(message, { description }),
  promise: toast.promise,
  dismiss: toast.dismiss,
};
