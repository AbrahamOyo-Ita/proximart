"use client";

import { ChevronRight } from "lucide-react";
import { Fragment } from "react";
import { cn } from "../lib/cn";
import { useLinkRenderer } from "./link-provider";

export type Crumb = { label: string; href?: string };

export function Breadcrumbs({
  items,
  className,
  label = "Breadcrumb",
}: {
  items: Crumb[];
  className?: string;
  label?: string;
}) {
  const Link = useLinkRenderer();

  return (
    <nav aria-label={label} className={cn("min-w-0", className)}>
      <ol className="flex flex-wrap items-center gap-1 text-body-sm">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <Fragment key={`${item.label}-${index}`}>
              <li className="flex min-w-0 items-center">
                {isLast || !item.href ? (
                  <span
                    aria-current={isLast ? "page" : undefined}
                    className={cn("truncate", isLast ? "font-medium text-ink" : "text-ink-muted")}
                  >
                    {item.label}
                  </span>
                ) : (
                  Link({
                    href: item.href,
                    className:
                      "truncate rounded-sm text-ink-muted hover:text-brand hover:underline underline-offset-4 focus-visible:focus-ring focus-visible:outline-none",
                    children: item.label,
                  })
                )}
              </li>
              {isLast ? null : (
                <li aria-hidden="true" className="flex items-center text-line-strong">
                  <ChevronRight className="size-4" strokeWidth={1.75} />
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
