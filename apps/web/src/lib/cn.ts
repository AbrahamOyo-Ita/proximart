import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/*
 * The type scale in tokens.css (`--text-caption` …) is unknown to
 * tailwind-merge, which would read `text-caption` as a colour and drop it
 * whenever a `text-ink` follows. Registering the sizes keeps both.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["hero", "display", "h1", "h2", "h3", "title", "body-lg", "body", "body-sm", "caption"],
    },
  },
});

/**
 * Same merge behaviour as `@proximart/ui`'s cn, implemented locally on purpose:
 * the UI barrel is a client module, so re-exporting a *function* from it makes
 * server components that call cn() fail at prerender time. Duplicating eight
 * lines keeps server files free of client references.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
