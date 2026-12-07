import { cn } from "@/lib/cn";

/**
 * The wordmark: a lime "location pin + P" mark in a teal tile, with the name
 * set in one tone of ink — the mark carries the colour, the name stays quiet.
 * The mark is drawn as paths, not an icon-font glyph, so it stays sharp from
 * 24px to 200px and can be exported for the app icons from the same geometry.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      role="img"
      aria-label="Proximart"
      className={cn("size-8", className)}
    >
      <rect width="40" height="40" rx="12" fill="var(--brand-teal)" />
      <path
        d="M20 8.5c-5.1 0-9.2 4.1-9.2 9.2 0 6.4 7.7 12.6 8.6 13.3.4.3.9.3 1.3 0 .9-.7 8.6-6.9 8.6-13.3 0-5.1-4.2-9.2-9.3-9.2Z"
        fill="var(--brand-lime)"
      />
      <path
        d="M17.1 22.6V14.4h4.1c2.1 0 3.6 1.4 3.6 3.4 0 2.1-1.6 3.5-3.7 3.5h-2.1v1.3h-1.9Zm1.9-3.1h1.9c1 0 1.7-.7 1.7-1.6 0-1-.7-1.6-1.7-1.6h-1.9v3.2Z"
        fill="var(--brand-teal)"
      />
    </svg>
  );
}

export function Logo({
  className,
  showWordmark = true,
}: {
  className?: string;
  showWordmark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      {showWordmark ? (
        <span className="text-[1.1875rem] leading-none font-semibold tracking-[-0.035em] text-ink">
          Proximart
        </span>
      ) : null}
    </span>
  );
}
