"use client";

import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { forwardRef, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { FieldShell, controlState } from "./field";
import type { SelectOption } from "./select";

export type ComboboxProps = {
  options: SelectOption[];
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  disabled?: boolean;
  isLoading?: boolean;
  className?: string;
  containerClassName?: string;
  name?: string;
  id?: string;
  /** Allows the user to clear a choice without picking another. */
  clearable?: boolean;
};

/**
 * Type-to-filter listbox. Radix Popover handles focus trapping and dismissal;
 * the listbox itself follows the WAI-ARIA combobox pattern, including
 * aria-activedescendant so screen readers follow the highlighted option.
 */
export const Combobox = forwardRef<HTMLButtonElement, ComboboxProps>(function Combobox(
  {
    options,
    value,
    onValueChange,
    placeholder = "Choose an option",
    searchPlaceholder = "Search…",
    emptyMessage = "No matches",
    label,
    hint,
    error,
    disabled,
    isLoading,
    className,
    containerClassName,
    name,
    id,
    clearable = false,
  },
  ref,
) {
  const generatedId = useId();
  const listboxId = `${id ?? generatedId}-listbox`;
  const inputId = id ?? generatedId;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selected = options.find((option) => option.value === value) ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(q) || option.description?.toLowerCase().includes(q),
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIndex(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  const select = (option: SelectOption) => {
    if (option.disabled) return;
    onValueChange?.(option.value);
    setOpen(false);
    // Return focus to the trigger, as the combobox pattern requires.
    requestAnimationFrame(() => document.getElementById(inputId)?.focus());
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, Math.max(filtered.length - 1, 0)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(Math.max(filtered.length - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const option = filtered[activeIndex];
      if (option) select(option);
    }
  };

  const activeOption = filtered[activeIndex];

  return (
    <FieldShell
      id={inputId}
      label={label}
      hint={hint}
      error={error}
      disabled={disabled}
      className={containerClassName}
    >
      {({ inputId: fieldId, describedBy, invalid }) => (
        <Popover.Root open={open} onOpenChange={setOpen}>
          <div className="relative">
            <Popover.Trigger
              ref={ref}
              id={fieldId}
              type="button"
              role="combobox"
              aria-expanded={open}
              aria-controls={listboxId}
              aria-haspopup="listbox"
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              disabled={disabled || isLoading}
              className={cn(
                "flex h-12 w-full items-center justify-between gap-2 rounded-md border bg-surface px-3 text-left",
                "transition-[border-color,box-shadow] duration-[var(--duration-fast)] ease-out",
                "hover:border-ink-muted/60",
                "focus-visible:border-brand focus-visible:shadow-[0_0_0_3px_var(--focus-ring-color)] focus-visible:outline-none",
                "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted",
                invalid ? controlState.error : "border-line-strong",
                clearable && selected ? "pr-20" : "pr-10",
                className,
              )}
            >
              <span className={cn("truncate text-body", selected ? "text-ink" : "text-ink-muted")}>
                {selected ? selected.label : placeholder}
              </span>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "size-5 shrink-0 text-ink-muted transition-transform duration-[var(--duration-fast)]",
                  open && "rotate-180",
                )}
                strokeWidth={1.75}
              />
            </Popover.Trigger>

            {clearable && selected ? (
              <button
                type="button"
                aria-label={`Clear ${label ? "selection" : "choice"}`}
                onClick={() => onValueChange?.("")}
                className="absolute top-1/2 right-10 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
              </button>
            ) : null}

            {name ? <input type="hidden" name={name} value={value ?? ""} /> : null}
          </div>

          <Popover.Portal>
            <Popover.Content
              sideOffset={6}
              align="start"
              className="z-50 w-[var(--radix-popover-trigger-width)] overflow-hidden rounded-md border border-line bg-surface shadow-md"
              onOpenAutoFocus={(event) => {
                event.preventDefault();
                inputRef.current?.focus();
              }}
            >
              <div className="flex items-center gap-2 border-b border-line px-3">
                <Search
                  aria-hidden="true"
                  className="size-4 shrink-0 text-ink-muted"
                  strokeWidth={1.75}
                />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={onKeyDown}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  aria-controls={listboxId}
                  aria-activedescendant={
                    activeOption ? `${listboxId}-option-${activeIndex}` : undefined
                  }
                  aria-autocomplete="list"
                  role="combobox"
                  aria-expanded="true"
                  className="h-12 w-full bg-transparent text-body text-ink outline-none placeholder:text-ink-muted"
                />
              </div>

              <ul
                ref={listRef}
                id={listboxId}
                role="listbox"
                aria-label={typeof label === "string" ? label : "Options"}
                className="max-h-[min(60vh,300px)] overflow-y-auto p-1"
              >
                {filtered.length === 0 ? (
                  <li className="px-3 py-8 text-center text-body-sm text-ink-muted">
                    {emptyMessage}
                  </li>
                ) : null}
                {filtered.map((option, index) => {
                  const isSelected = option.value === value;
                  const isActive = index === activeIndex;
                  return (
                    <li
                      key={option.value}
                      id={`${listboxId}-option-${index}`}
                      data-index={index}
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={option.disabled || undefined}
                      onMouseEnter={() => setActiveIndex(index)}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => select(option)}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-sm px-3 py-2 text-body",
                        isActive && "bg-surface-muted",
                        isSelected ? "font-medium text-brand" : "text-ink",
                        option.disabled && "pointer-events-none opacity-50",
                      )}
                    >
                      <span className="flex flex-col">
                        <span>{option.label}</span>
                        {option.description ? (
                          <span className="text-body-sm text-ink-muted">{option.description}</span>
                        ) : null}
                      </span>
                      {isSelected ? (
                        <Check aria-hidden="true" className="size-4 text-brand" strokeWidth={2} />
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      )}
    </FieldShell>
  );
});

Combobox.displayName = "Combobox";
