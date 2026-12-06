"use client";

import { Button, IconButton } from "@proximart/ui";
import { Share2 } from "lucide-react";
import { useShare } from "@/lib/use-share";

/**
 * One button, two shapes. `variant="icon"` is for cards and headers; the label
 * is always present for screen readers either way.
 */
export function ShareButton({
  title,
  text,
  url,
  variant = "button",
}: {
  title: string;
  text?: string;
  url: string;
  variant?: "button" | "icon";
}) {
  const share = useShare();

  if (variant === "icon") {
    return (
      <IconButton
        aria-label={`Share ${title}`}
        variant="ghost"
        size="sm"
        onClick={() => void share({ title, text, url })}
      >
        <Share2 aria-hidden="true" className="size-4" />
      </IconButton>
    );
  }

  return (
    <Button variant="outline" onClick={() => void share({ title, text, url })}>
      <Share2 aria-hidden="true" className="size-4" />
      Share
    </Button>
  );
}
