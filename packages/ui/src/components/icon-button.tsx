"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Loader2, type LucideIcon } from "lucide-react";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "../lib/cn";

const iconButtonVariants = cva(
  [
    "relative inline-flex shrink-0 items-center justify-center rounded-md",
    "transition-[background-color,border-color,color,box-shadow] duration-[var(--duration-fast)] ease-out",
    "focus-visible:focus-ring active:translate-y-px",
    "disabled:pointer-events-none disabled:opacity-40",
  ],
  {
    variants: {
      variant: {
        primary: "bg-brand text-white hover:bg-teal-500 focus-visible:focus-ring-inverse",
        secondary: "bg-teal-50 text-brand hover:bg-teal-100",
        ghost: "text-ink-muted hover:bg-surface-muted hover:text-ink",
        outline: "border border-line-strong bg-surface text-ink hover:bg-surface-muted",
        destructive: "bg-danger text-white hover:bg-danger-ink",
      },
      /** Every size clears the 44×44 minimum target, as the brand requires. */
      size: {
        sm: "size-11",
        md: "size-12",
        lg: "size-14",
      },
    },
    defaultVariants: { variant: "ghost", size: "md" },
  },
);

type BaseProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> &
  VariantProps<typeof iconButtonVariants> & {
    /** Required: an icon button with no accessible name is a bug. */
    "aria-label": string;
    isLoading?: boolean;
    /** Pass a lucide icon component or any 20px node. */
    icon?: LucideIcon;
    children?: ReactNode;
  };

export const IconButton = forwardRef<HTMLButtonElement, BaseProps>(function IconButton(
  {
    className,
    variant,
    size,
    isLoading,
    icon: Icon,
    children,
    type = "button",
    disabled,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(iconButtonVariants({ variant, size }), className)}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      {...props}
    >
      {isLoading ? (
        <Loader2 aria-hidden="true" className="size-5 animate-spin" strokeWidth={1.75} />
      ) : Icon ? (
        <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
      ) : (
        children
      )}
    </button>
  );
});

IconButton.displayName = "IconButton";
