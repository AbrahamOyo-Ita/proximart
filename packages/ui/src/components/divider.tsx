import type { HTMLAttributes } from "react";
import { cn } from "../lib/cn";

type DividerProps = HTMLAttributes<HTMLDivElement> & {
  orientation?: "horizontal" | "vertical";
  label?: string;
};

export function Divider({ className, orientation = "horizontal", label, ...props }: DividerProps) {
  if (orientation === "vertical") {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        className={cn("h-full w-px self-stretch bg-line", className)}
        {...props}
      />
    );
  }

  if (label) {
    return (
      <div role="separator" className={cn("flex items-center gap-3", className)} {...props}>
        <span className="h-px flex-1 bg-line" />
        <span className="text-caption text-ink-muted">{label}</span>
        <span className="h-px flex-1 bg-line" />
      </div>
    );
  }

  return <div role="separator" className={cn("h-px w-full bg-line", className)} {...props} />;
}
