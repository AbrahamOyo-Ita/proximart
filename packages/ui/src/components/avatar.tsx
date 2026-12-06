"use client";

import * as AvatarPrimitive from "@radix-ui/react-avatar";
import { useState } from "react";
import { cn } from "../lib/cn";

const sizeMap = {
  xs: "size-7 text-[11px]",
  sm: "size-9 text-body-sm",
  md: "size-11 text-body",
  lg: "size-14 text-title",
  xl: "size-20 text-h3",
} as const;

export type AvatarSize = keyof typeof sizeMap;

export type AvatarProps = {
  src?: string | null;
  name: string;
  size?: AvatarSize;
  className?: string;
  /** Green dot for online, lime ring for verified sellers etc. */
  status?: "online" | "offline" | "busy";
  ring?: boolean;
};

export function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return `${first}${second}`.toUpperCase() || "P";
}

export function Avatar({ src, name, size = "md", className, status, ring }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <AvatarPrimitive.Root
        className={cn(
          "inline-flex items-center justify-center overflow-hidden rounded-full bg-beige",
          ring && "ring-2 ring-surface ring-offset-1 ring-offset-line",
          sizeMap[size],
        )}
      >
        {showImage ? (
          <AvatarPrimitive.Image
            src={src ?? undefined}
            alt={name}
            onLoadingStatusChange={(status) => {
              if (status === "error") setFailed(true);
            }}
            className="size-full object-cover"
          />
        ) : (
          <AvatarPrimitive.Fallback
            delayMs={0}
            className="flex size-full items-center justify-center bg-teal-50 font-semibold text-brand"
          >
            <span aria-hidden="true">{initialsFrom(name)}</span>
            <span className="sr-only">{name}</span>
          </AvatarPrimitive.Fallback>
        )}
      </AvatarPrimitive.Root>
      {status ? (
        <span
          aria-label={status === "online" ? "Online" : status === "busy" ? "Busy" : "Offline"}
          role="img"
          className={cn(
            "absolute right-0 bottom-0 block rounded-full border-2 border-surface",
            size === "xs" || size === "sm" ? "size-2.5" : "size-3",
            status === "online" && "bg-lime-500",
            status === "busy" && "bg-accent",
            status === "offline" && "bg-line-strong",
          )}
        />
      ) : null}
    </span>
  );
}

export function AvatarGroup({
  people,
  max = 4,
  size = "sm",
  className,
}: {
  people: { name: string; src?: string | null }[];
  max?: number;
  size?: AvatarSize;
  className?: string;
}) {
  const visible = people.slice(0, max);
  const overflow = people.length - visible.length;

  return (
    <span className={cn("flex items-center", className)}>
      {visible.map((person, index) => (
        <span key={`${person.name}-${index}`} className={cn(index > 0 && "-ml-2")}>
          <Avatar name={person.name} src={person.src} size={size} className="ring-2 ring-surface" />
        </span>
      ))}
      {overflow > 0 ? (
        <span
          className={cn(
            "-ml-2 inline-flex items-center justify-center rounded-full bg-surface-muted font-medium text-ink-muted ring-2 ring-surface",
            sizeMap[size],
          )}
        >
          <span aria-hidden="true">+{overflow}</span>
          <span className="sr-only">and {overflow} more</span>
        </span>
      ) : null}
    </span>
  );
}
