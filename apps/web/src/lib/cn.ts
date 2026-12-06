import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Same merge behaviour as `@proximart/ui`'s cn, implemented locally on purpose:
 * the UI barrel is a client module, so re-exporting a *function* from it makes
 * server components that call cn() fail at prerender time. Duplicating eight
 * lines keeps server files free of client references.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
