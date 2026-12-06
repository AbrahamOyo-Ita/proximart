"use client";

import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "../lib/cn";

export type CardProps = HTMLAttributes<HTMLDivElement> & {
  /** Lifts on hover and shows a pointer: for cards that navigate. */
  interactive?: boolean;
  /** Removes padding so media can bleed to the edge. */
  padded?: boolean;
  tone?: "surface" | "muted" | "beige" | "brand";
};

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { className, interactive, padded = true, tone = "surface", children, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        "relative overflow-hidden rounded-lg border shadow-sm",
        tone === "surface" && "border-line bg-surface",
        tone === "muted" && "border-line bg-surface-muted",
        tone === "beige" && "border-beige-300/60 bg-beige",
        tone === "brand" && "border-brand bg-brand text-white",
        padded && "p-4",
        interactive &&
          "transition-[transform,box-shadow,border-color] duration-[var(--duration-base)] ease-out focus-within:shadow-md hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
});

Card.displayName = "Card";

export function CardHeader({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("flex items-start justify-between gap-3", className)}>{children}</div>;
}

export function CardTitle({
  className,
  children,
  as: Tag = "h3",
}: {
  className?: string;
  children: ReactNode;
  as?: "h2" | "h3" | "h4";
}) {
  return (
    <Tag className={cn("text-title leading-snug font-semibold text-ink", className)}>
      {children}
    </Tag>
  );
}

export function CardBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("flex flex-col gap-1", className)}>{children}</div>;
}

export function CardFooter({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("mt-3 flex items-center justify-between gap-3", className)}>{children}</div>
  );
}
