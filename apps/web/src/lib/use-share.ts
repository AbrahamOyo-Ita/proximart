"use client";

import { useCallback } from "react";
import { toast } from "@proximart/ui";

/**
 * Sharing has three honest outcomes and each gets its own message: the native
 * share sheet (phones), a copied link (desktops), and an impossible clipboard
 * (older browsers), where the link is shown so it can be copied by hand.
 */
export type ShareTarget = {
  title: string;
  text?: string;
  /** Absolute or root-relative; relative is resolved against the current origin. */
  url: string;
};

function absolute(url: string): string {
  if (/^https?:\/\//.test(url)) return url;
  if (typeof window === "undefined") return url;
  return new URL(url, window.location.origin).toString();
}

export function useShare() {
  return useCallback(async (target: ShareTarget): Promise<"shared" | "copied" | "failed"> => {
    const url = absolute(target.url);
    const payload: ShareData = { title: target.title, text: target.text ?? target.title, url };

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share(payload);
        return "shared";
      } catch (error) {
        // A dismissed sheet is not a failure; anything else falls through to copy.
        if (error instanceof DOMException && error.name === "AbortError") return "failed";
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied", {
        description: "Paste it in WhatsApp, a text or anywhere else.",
        action: {
          label: "Share to WhatsApp",
          onClick: () => window.open(whatsappUrl(`${target.title} ${url}`), "_blank", "noopener"),
        },
      });
      return "copied";
    } catch {
      toast.error("Could not copy the link", { description: url });
      return "failed";
    }
  }, []);
}

export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
