"use client";

import { Check, X } from "lucide-react";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "../lib/cn";

type ChipSize = "sm" | "md";

/** Interactive chips keep a 44px touch target; decorative tags may be small. */
const sizeClass: Record<ChipSize, string> = {
  sm: "min-h-11 px-3 text-caption",
  md: "min-h-11 px-4 text-body-sm",
};
const staticSizeClass: Record<ChipSize, string> = {
  sm: "h-7 px-2.5 text-caption",
  md: "h-8 px-3 text-body-sm",
};

export type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: ChipSize;
  selected?: boolean;
  leadingIcon?: ReactNode;
  onRemove?: () => void;
  removeLabel?: string;
  children: ReactNode;
};

/** A compact, tappable token — categories, active filters, quick picks. */
export const Chip = forwardRef<HTMLButtonElement, ChipProps>(function Chip(
  {
    className,
    size = "md",
    selected = false,
    leadingIcon,
    onRemove,
    removeLabel,
    children,
    disabled,
    ...props
  },
  ref,
) {
  const interactive = !props.onClick && !onRemove ? false : true;
  const Tag = interactive ? "button" : "span";

  return (
    <Tag
      ref={interactive ? (ref as React.Ref<HTMLButtonElement>) : undefined}
      type={interactive ? "button" : undefined}
      aria-pressed={interactive ? selected : undefined}
      disabled={interactive ? disabled : undefined}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border font-medium whitespace-nowrap",
        "transition-[background-color,border-color,color,box-shadow] duration-[var(--duration-fast)] ease-out",
        interactive &&
          "hover:border-ink-muted/50 focus-visible:focus-ring focus-visible:outline-none active:translate-y-px disabled:pointer-events-none disabled:opacity-50",
        selected
          ? "border-brand bg-brand text-white hover:bg-brand-pressed"
          : "border-line-strong bg-surface text-ink hover:bg-surface-muted",
        interactive ? sizeClass[size] : staticSizeClass[size],
        className,
      )}
      {...props}
    >
      {selected ? (
        <Check aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
      ) : leadingIcon ? (
        <span aria-hidden="true" className="[&_svg]:size-4">
          {leadingIcon}
        </span>
      ) : null}
      {children}
      {onRemove ? (
        <span
          role="button"
          tabIndex={-1}
          aria-label={removeLabel ?? "Remove filter"}
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          className="-mr-1 ml-0.5 flex size-5 items-center justify-center rounded-full hover:bg-black/10"
        >
          <X aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
        </span>
      ) : null}
    </Tag>
  );
});

export type FilterChipProps = Omit<ChipProps, "selected"> & {
  selected: boolean;
  count?: number;
};

export function FilterChip({ count, children, className, ...props }: FilterChipProps) {
  return (
    <Chip aria-pressed={props.selected} className={cn("gap-2", className)} {...props}>
      {children}
      {typeof count === "number" ? (
        <span
          className={cn(
            "rounded-full px-1.5 py-0.5 text-[11px] leading-none tabular",
            props.selected ? "bg-white/20 text-white" : "bg-surface-muted text-ink-muted",
          )}
        >
          {count}
        </span>
      ) : null}
    </Chip>
  );
}
