"use client";

import { Search, X } from "lucide-react";
import { forwardRef, useId, useState, type FormEvent } from "react";
import { cn } from "../lib/cn";
import { Kbd } from "./kbd";

export type SearchInputProps = {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onSearch?: (value: string) => void;
  placeholder?: string;
  label?: string;
  /** Hides the visible label but keeps it for screen readers. */
  hideLabel?: boolean;
  autoFocus?: boolean;
  isLoading?: boolean;
  disabled?: boolean;
  className?: string;
  /** e.g. "⌘K" — rendered as a Kbd hint inside the field. */
  shortcutHint?: string;
  size?: "sm" | "md";
  id?: string;
  name?: string;
};

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  {
    value,
    defaultValue,
    onChange,
    onSearch,
    placeholder = "Search Proximart",
    label = "Search",
    hideLabel = false,
    autoFocus,
    isLoading,
    disabled,
    className,
    shortcutHint,
    size = "md",
    id,
    name,
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const isControlled = value !== undefined;
  const [internal, setInternal] = useState(defaultValue ?? "");
  const current = isControlled ? value : internal;

  const update = (next: string) => {
    if (!isControlled) setInternal(next);
    onChange?.(next);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSearch?.(current);
  };

  return (
    <form role="search" onSubmit={submit} className={cn("w-full", className)}>
      <label htmlFor={inputId} className={cn(hideLabel && "sr-only")}>
        {label}
      </label>
      <div
        className={cn(
          // Borderless on purpose: a search field is a place to type, not a box.
          // On focus it lifts to white and gains one soft teal edge — no lime.
          "group flex w-full items-center gap-2.5 rounded-xl bg-surface-muted px-3.5",
          "transition-[background-color,box-shadow] duration-[var(--duration-fast)]",
          "focus-within:bg-surface focus-within:shadow-[0_0_0_1.5px_var(--color-brand),0_0_0_5px_var(--focus-soft)]",
          "hover:bg-surface-muted/75",
          size === "md" ? "h-12" : "h-11",
        )}
      >
        <Search
          aria-hidden="true"
          className="size-[18px] shrink-0 text-ink-muted transition-colors group-focus-within:text-brand"
          strokeWidth={1.9}
        />
        <input
          ref={ref}
          id={inputId}
          name={name}
          type="search"
          role="searchbox"
          autoFocus={autoFocus}
          disabled={disabled}
          aria-busy={isLoading || undefined}
          value={current}
          placeholder={placeholder}
          onChange={(event) => update(event.target.value)}
          className="h-full w-full min-w-0 bg-transparent text-body text-ink outline-none placeholder:text-ink-muted/80 [&::-webkit-search-cancel-button]:hidden"
        />
        {current ? (
          <button
            type="button"
            onClick={() => {
              update("");
              onSearch?.("");
            }}
            aria-label="Clear search"
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
          >
            <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </button>
        ) : shortcutHint ? (
          <span aria-hidden="true" className="hidden shrink-0 sm:block">
            <Kbd>{shortcutHint}</Kbd>
          </span>
        ) : null}
      </div>
    </form>
  );
});

SearchInput.displayName = "SearchInput";
