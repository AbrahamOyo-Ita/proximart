"use client";

import { createContext, useContext, type ReactNode } from "react";

export type RenderLinkArgs = {
  href: string;
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
  prefetch?: boolean;
};

/**
 * packages/ui must not depend on Next.js, so anything that navigates renders
 * through this renderer. apps/web plugs in next/link via <LinkProvider>; the
 * default is a plain anchor so the design system also works in Storybook,
 * tests and any future React Native Web shell.
 */
export type LinkRenderer = (args: RenderLinkArgs) => ReactNode;

const defaultRenderer: LinkRenderer = ({ href, className, children, ...rest }) => (
  <a href={href} className={className} aria-label={rest["aria-label"]}>
    {children}
  </a>
);

const LinkContext = createContext<LinkRenderer>(defaultRenderer);

export function LinkProvider({
  renderLink,
  children,
}: {
  renderLink: LinkRenderer;
  children: ReactNode;
}) {
  return <LinkContext.Provider value={renderLink}>{children}</LinkContext.Provider>;
}

export function useLinkRenderer(): LinkRenderer {
  return useContext(LinkContext);
}
