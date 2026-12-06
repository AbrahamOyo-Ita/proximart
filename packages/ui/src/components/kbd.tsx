import type { HTMLAttributes } from "react";
import { cn } from "../lib/cn";

export function Kbd({ className, children, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-[6px] border border-line",
        "bg-surface px-1.5 font-sans text-[11px] font-medium text-ink-muted",
        "shadow-[inset_0_-1px_0_var(--border)]",
        className,
      )}
      {...props}
    >
      {children}
    </kbd>
  );
}
