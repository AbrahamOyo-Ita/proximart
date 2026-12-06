"use client";

import { EASE_OUT, cn, useReducedMotion } from "@proximart/ui";
import { motion } from "motion/react";
import { ChevronRight } from "lucide-react";

/**
 * Sections fade and rise 12px once, when they enter the viewport. The stagger
 * is a 40ms delay per child, capped so a long page never feels slow.
 */
export function Reveal({
  children,
  index = 0,
  className,
}: {
  children: React.ReactNode;
  index?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={cn(className, "motion-safe:will-change-transform")}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -64px 0px" }}
      transition={{ duration: 0.24, ease: EASE_OUT, delay: Math.min(index, 6) * 0.04 }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeader({
  title,
  description,
  headingId,
  onSeeAll,
  seeAllLabel = "See all",
  className,
}: {
  title: string;
  description?: string;
  headingId: string;
  onSeeAll?: () => void;
  seeAllLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex items-end justify-between gap-3", className)}>
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id={headingId} className="text-h2 font-semibold text-balance text-ink">
          {title}
        </h2>
        {description ? (
          <p className="max-w-[60ch] text-body-sm text-pretty text-ink-muted">{description}</p>
        ) : null}
      </div>
      {onSeeAll ? (
        <button
          type="button"
          onClick={onSeeAll}
          className="inline-flex h-11 shrink-0 items-center gap-0.5 rounded-sm px-2 text-body-sm font-medium text-brand transition-colors duration-[var(--duration-fast)] hover:bg-teal-50 focus-visible:focus-ring focus-visible:outline-none"
        >
          {seeAllLabel}
          <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </button>
      ) : null}
    </div>
  );
}
