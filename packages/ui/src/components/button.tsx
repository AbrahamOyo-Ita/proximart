"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "../lib/cn";

const buttonVariants = cva(
  [
    "relative inline-flex items-center justify-center gap-2 whitespace-nowrap",
    "font-medium select-none",
    "transition-[background-color,border-color,color,box-shadow,transform] duration-[var(--duration-fast)] ease-out",
    "focus-visible:focus-ring",
    "active:translate-y-px",
    "disabled:pointer-events-none disabled:opacity-50",
    "aria-disabled:pointer-events-none aria-disabled:opacity-50",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-brand text-white shadow-sm hover:bg-teal-500 focus-visible:focus-ring-inverse active:bg-brand-pressed",
        secondary: "bg-teal-50 text-brand hover:bg-teal-100 active:bg-teal-200",
        ghost: "bg-transparent text-ink hover:bg-surface-muted active:bg-line/60",
        outline:
          "border border-line-strong bg-surface text-ink hover:bg-surface-muted active:bg-line/40",
        destructive:
          "bg-danger text-white shadow-sm hover:bg-danger-ink focus-visible:focus-ring-inverse active:bg-danger-ink",
        link: "bg-transparent px-0 text-brand underline-offset-4 hover:underline active:text-brand-pressed",
      },
      size: {
        sm: "h-11 min-w-11 rounded-sm px-3 text-body-sm",
        md: "h-12 min-w-12 rounded-md px-4 text-body",
        lg: "h-14 min-w-14 rounded-md px-6 text-body-lg",
      },
      fullWidth: {
        true: "w-full",
        false: "",
      },
    },
    compoundVariants: [
      { variant: "link", size: "sm", class: "h-auto min-h-11 px-0" },
      { variant: "link", size: "md", class: "h-auto min-h-11 px-0" },
      { variant: "link", size: "lg", class: "h-auto min-h-11 px-0" },
    ],
    defaultVariants: { variant: "primary", size: "md", fullWidth: false },
  },
);

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    /** Shows a spinner, blocks pointer events and sets aria-busy. */
    isLoading?: boolean;
    /** Replaces the label while loading — keeps width stable, never shifts. */
    loadingText?: string;
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
  };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant,
    size,
    fullWidth,
    isLoading = false,
    loadingText,
    leftIcon,
    rightIcon,
    children,
    disabled,
    type = "button",
    ...props
  },
  ref,
) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size, fullWidth }), className)}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      aria-live={isLoading ? "polite" : undefined}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 aria-hidden="true" className="size-5 animate-spin" strokeWidth={1.75} />
          <span>{loadingText ?? children}</span>
        </>
      ) : (
        <>
          {leftIcon ? (
            <span aria-hidden="true" className="[&_svg]:size-5">
              {leftIcon}
            </span>
          ) : null}
          {children}
          {rightIcon ? (
            <span aria-hidden="true" className="[&_svg]:size-5">
              {rightIcon}
            </span>
          ) : null}
        </>
      )}
    </button>
  );
});

Button.displayName = "Button";

export { buttonVariants };
