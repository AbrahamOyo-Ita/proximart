"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  EASE_OUT,
  cn,
  useReducedMotion,
} from "@proximart/ui";
import type { CitySlug } from "@proximart/shared";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronDown, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { track } from "@/lib/analytics";
import type { Scene, SceneField } from "./landing-scenes";

const CITY_FIELD: SceneField = {
  id: "city",
  label: "Location",
  options: [
    { value: "calabar", label: "Calabar" },
    { value: "uyo", label: "Uyo" },
  ],
};

/**
 * The hero search: three quiet fields and a black button.
 *
 * The fields are filters — each one maps to a real filter on the destination.
 * Pressing the button slides a text field across them from the right, so the
 * bar becomes one wide input; Enter (or the button again) goes. Typed text goes
 * to search results, an empty field goes to the filtered listings. Escape or
 * the close button slides the fields back.
 */
export function HeroSearch({
  scene,
  values,
  onValueChange,
  city,
  onCityChange,
  onTypingChange,
}: {
  scene: Scene;
  values: Record<string, string>;
  onValueChange: (fieldId: string, value: string) => void;
  city: CitySlug;
  onCityChange: (city: CitySlug) => void;
  onTypingChange: (typing: boolean) => void;
}) {
  const router = useRouter();
  const requireAuth = useRequireAuth();
  const reduceMotion = useReducedMotion();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [typing, setTyping] = useState(false);
  const [term, setTerm] = useState("");

  const fields = scene.usesLocation ? [CITY_FIELD, ...scene.fields] : scene.fields;

  useEffect(() => {
    onTypingChange(typing);
    if (typing) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), reduceMotion ? 0 : 180);
      return () => window.clearTimeout(timer);
    }
  }, [typing, onTypingChange, reduceMotion]);

  const submit = () => {
    const query = term.trim();
    track({ name: "search_submitted", surface: `hero_${scene.id}`, term_length: query.length });
    if (query) {
      router.push(`/search?q=${encodeURIComponent(query)}`);
      return;
    }
    const href = scene.destination(values);
    if (scene.requiresAccount) {
      requireAuth({ type: "pay_bill", target: "a bill", next: href }, () => router.push(href));
    } else {
      router.push(href);
    }
  };

  const close = () => {
    setTyping(false);
    setTerm("");
  };

  return (
    <form
      role="search"
      aria-label={`Search ${scene.label.toLowerCase()}`}
      onSubmit={(event) => {
        event.preventDefault();
        if (!typing) setTyping(true);
        else submit();
      }}
      className={cn(
        "relative mx-auto flex h-[68px] w-full max-w-[680px] items-center gap-1 rounded-full bg-surface p-2",
        "shadow-[0_18px_50px_-28px_rgb(16_26_20/0.45)] ring-1 ring-line",
        // Focus belongs to the whole pill, not to the naked input inside it.
        "transition-[box-shadow] duration-[var(--duration-fast)] focus-within:ring-2 focus-within:ring-brand",
        "focus-within:shadow-[0_18px_50px_-24px_rgb(16_26_20/0.4)]",
      )}
    >
      <div className="relative flex h-full min-w-0 flex-1 items-center">
        {/* Fields */}
        <motion.div
          aria-hidden={typing || undefined}
          inert={typing || undefined}
          animate={typing ? { opacity: 0, x: -24 } : { opacity: 1, x: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.28, ease: EASE_OUT }}
          // The third field hides below sm, so the grid drops to two columns there.
          className={cn("grid h-full w-full grid-cols-2 items-center", fields.length > 2 && "sm:grid-cols-3")}
        >
          {fields.map((field, index) => (
            <FieldPicker
              key={`${scene.id}-${field.id}`}
              field={field}
              value={field.id === "city" ? city : (values[field.id] ?? field.options[0]?.value ?? "")}
              onChange={(value) =>
                field.id === "city" ? onCityChange(value as CitySlug) : onValueChange(field.id, value)
              }
              divider={index > 0}
              className={index === 2 ? "hidden sm:flex" : undefined}
            />
          ))}
        </motion.div>

        {/* The sliding input */}
        <AnimatePresence>
          {typing ? (
            <motion.div
              key="input"
              initial={reduceMotion ? false : { clipPath: "inset(0 0 0 100% round 999px)" }}
              animate={{ clipPath: "inset(0 0 0 0% round 999px)" }}
              exit={reduceMotion ? undefined : { clipPath: "inset(0 0 0 100% round 999px)" }}
              transition={{ duration: reduceMotion ? 0 : 0.38, ease: EASE_OUT }}
              className="absolute inset-0 flex items-center gap-2 rounded-full bg-surface-muted/80 pr-1 pl-4"
            >
              <Search aria-hidden="true" className="size-5 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <label htmlFor="hero-search-input" className="sr-only">
                Search Proximart
              </label>
              <input
                ref={inputRef}
                id="hero-search-input"
                type="search"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    close();
                  }
                }}
                placeholder={scene.placeholder}
                autoComplete="off"
                enterKeyHint="search"
                className="h-full min-w-0 flex-1 bg-transparent text-body text-ink placeholder:text-ink-muted focus:outline-none focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              <button
                type="button"
                onClick={close}
                aria-label="Close search and show filters"
                className="flex size-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
              >
                <X aria-hidden="true" className="size-4" strokeWidth={2} />
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <button
        type="submit"
        aria-label={typing ? (term.trim() ? `Search for ${term.trim()}` : `Show ${scene.label.toLowerCase()}`) : "Search"}
        className="relative flex size-[52px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-ink text-surface shadow-md transition-[background-color,transform] duration-[var(--duration-fast)] hover:bg-brand active:scale-95 focus-visible:focus-ring focus-visible:outline-none"
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={typing ? "go" : "search"}
            initial={reduceMotion ? false : { y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduceMotion ? undefined : { y: -16, opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            className="flex"
          >
            {typing ? (
              <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2} />
            ) : (
              <Search aria-hidden="true" className="size-5" strokeWidth={2} />
            )}
          </motion.span>
        </AnimatePresence>
      </button>
    </form>
  );
}

function FieldPicker({
  field,
  value,
  onChange,
  divider,
  className,
}: {
  field: SceneField;
  value: string;
  onChange: (value: string) => void;
  divider: boolean;
  className?: string;
}) {
  const current = field.options.find((option) => option.value === value) ?? field.options[0];
  return (
    <div className={cn("relative flex h-full min-w-0 items-center", className)}>
      {divider ? <span aria-hidden="true" className="absolute left-0 h-8 w-px bg-line" /> : null}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`${field.label}: ${current?.label ?? ""}`}
            className="group flex h-full w-full min-w-0 flex-col items-start justify-center rounded-full px-3 text-left transition-colors hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none data-[state=open]:bg-surface-muted sm:px-5"
          >
            <span className="text-caption leading-tight text-ink-muted">{field.label}</span>
            <span className="flex w-full min-w-0 items-center justify-between gap-1">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={current?.value}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="truncate text-body-sm font-medium text-ink"
                >
                  {current?.label}
                </motion.span>
              </AnimatePresence>
              <ChevronDown
                aria-hidden="true"
                className="size-4 shrink-0 text-ink-muted transition-transform group-data-[state=open]:rotate-180"
                strokeWidth={1.75}
              />
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" sideOffset={14} className="min-w-56 rounded-2xl p-1.5 shadow-lg">
          <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
            {field.options.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value} className="relative rounded-lg">
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
