"use client";

import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../lib/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap [&_svg]:size-3.5 [&_svg]:shrink-0",
  {
    variants: {
      tone: {
        neutral: "bg-surface-muted text-ink-muted",
        brand: "bg-teal-50 text-brand",
        solid: "bg-brand text-white",
        lime: "bg-lime-200 text-ink",
        accent: "bg-accent text-ink",
        success: "bg-success-soft text-success-ink",
        warning: "bg-warning-soft text-warning-ink",
        danger: "bg-danger-soft text-danger-ink",
        info: "bg-info-soft text-info-ink",
        outline: "border border-line-strong bg-surface text-ink",
        demo: "border border-[color-mix(in_oklab,var(--brand-orange)_25%,transparent)] bg-beige text-brand",
      },
      size: {
        sm: "h-5 px-2 text-[11px] leading-none",
        md: "h-6 px-2.5 text-caption",
        lg: "h-7 px-3 text-body-sm",
      },
    },
    defaultVariants: { tone: "neutral", size: "md" },
  },
);

export type BadgeProps = HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof badgeVariants> & {
    icon?: ReactNode;
    /** Render a dot before the label, e.g. live status. */
    dot?: boolean;
  };

export function Badge({ className, tone, size, icon, dot, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ tone, size }), className)} {...props}>
      {dot ? <span aria-hidden="true" className="size-1.5 rounded-full bg-current" /> : null}
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      {children}
    </span>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <Badge tone="demo" size="sm" className={cn("font-semibold tracking-wide", className)}>
      Demo
    </Badge>
  );
}

export { badgeVariants };
