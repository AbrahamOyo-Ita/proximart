"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { IconButton } from "./icon-button";

export type CarouselProps = {
  children: ReactNode;
  /** Accessible name for the scroll region. */
  label: string;
  className?: string;
  showArrows?: boolean;
};

/**
 * Scroll-snap carousel. Native scrolling on touch (momentum, keyboard,
 * screen-reader swipe all work untouched); arrows are a desktop nicety that
 * disable themselves at the ends.
 */
export function Carousel({ children, label, className, showArrows = true }: CarouselProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const update = useCallback(() => {
    const node = scrollerRef.current;
    if (!node) return;
    setCanScrollLeft(node.scrollLeft > 8);
    setCanScrollRight(node.scrollLeft + node.clientWidth < node.scrollWidth - 8);
  }, []);

  useEffect(() => {
    update();
    const node = scrollerRef.current;
    if (!node) return;
    node.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => {
      node.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [update]);

  const scrollBy = (direction: 1 | -1) => {
    const node = scrollerRef.current;
    if (!node) return;
    const amount = Math.max(240, node.clientWidth * 0.8);
    node.scrollBy({ left: amount * direction, behavior: "smooth" });
  };

  return (
    <div className={cn("group/carousel relative", className)}>
      <div
        ref={scrollerRef}
        role="region"
        aria-label={label}
        tabIndex={0}
        className={cn(
          "no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1",
          "focus-visible:rounded-md focus-visible:focus-ring focus-visible:outline-none",
          "[scroll-padding-inline:4px]",
        )}
      >
        {children}
      </div>

      {showArrows ? (
        <>
          <div className="pointer-events-none absolute top-1/2 -left-3 hidden -translate-y-1/2 md:block">
            <IconButton
              aria-label="Scroll left"
              variant="outline"
              size="sm"
              icon={ChevronLeft}
              disabled={!canScrollLeft}
              onClick={() => scrollBy(-1)}
              className="pointer-events-auto bg-surface shadow-sm disabled:opacity-0"
            />
          </div>
          <div className="pointer-events-none absolute top-1/2 -right-3 hidden -translate-y-1/2 md:block">
            <IconButton
              aria-label="Scroll right"
              variant="outline"
              size="sm"
              icon={ChevronRight}
              disabled={!canScrollRight}
              onClick={() => scrollBy(1)}
              className="pointer-events-auto bg-surface shadow-sm disabled:opacity-0"
            />
          </div>
        </>
      ) : null}
    </div>
  );
}

export function CarouselItem({
  children,
  className,
  width = "sm",
}: {
  children: ReactNode;
  className?: string;
  width?: "xs" | "sm" | "md" | "lg";
}) {
  const widths = {
    xs: "basis-[70%] sm:basis-[45%] lg:basis-[26%]",
    sm: "basis-[80%] sm:basis-[46%] lg:basis-[31%]",
    md: "basis-[88%] sm:basis-[60%] lg:basis-[46%]",
    lg: "basis-[92%] sm:basis-[75%] lg:basis-[60%]",
  } as const;

  return (
    <div className={cn("shrink-0 snap-start self-stretch", widths[width], className)}>
      {children}
    </div>
  );
}
