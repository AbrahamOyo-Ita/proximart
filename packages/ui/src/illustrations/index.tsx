import type { SVGProps } from "react";

/**
 * Brand illustrations — flat 2D, simple shapes, no gradients, no outline
 * heavier than 2px. Palette is exactly three families: teal (brand structure),
 * lime (one accent per scene), beige (warm fill) plus surface white for cut-outs.
 *
 * They are decorative by default (`aria-hidden`); the parent EmptyState/ErrorState
 * supplies the real heading, so screen readers never hear a description of art.
 * Pass `title` only when the illustration stands completely alone.
 */
type IllustrationProps = SVGProps<SVGSVGElement> & {
  title?: string;
};

const TEAL = "var(--brand-teal, #0E4937)";
const LIME = "var(--brand-lime, #72BF00)";
const BEIGE = "var(--brand-beige, #FBE9D1)";
const WHITE = "var(--surface, #FFFFFF)";
const INK_MUTED = "rgba(16, 26, 20, 0.32)";

function Frame({
  children,
  title,
  className,
  ...props
}: IllustrationProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 240 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={title ? "img" : "presentation"}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* no-results                                                                 */
/* -------------------------------------------------------------------------- */
export function NoResultsIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <rect x="34" y="42" width="118" height="96" rx="16" fill={BEIGE} />
      <rect x="52" y="62" width="62" height="8" rx="4" fill={WHITE} />
      <rect x="52" y="80" width="82" height="8" rx="4" fill={WHITE} opacity="0.72" />
      <rect x="52" y="98" width="46" height="8" rx="4" fill={WHITE} opacity="0.72" />
      <rect x="52" y="116" width="58" height="8" rx="4" fill={WHITE} opacity="0.45" />
      <circle cx="152" cy="86" r="34" fill={TEAL} opacity="0.08" />
      <circle cx="152" cy="86" r="27" stroke={TEAL} strokeWidth="2" />
      <circle cx="152" cy="86" r="21" fill={WHITE} />
      <path
        d="M150 76c-6 0-10 4.3-10 10 0 5.6 4 10 10 10s10-4.4 10-10c0-5.7-4.4-10-10-10Zm0 4.6a5.4 5.4 0 0 1 0 10.8 5.4 5.4 0 0 1 0-10.8Z"
        fill={LIME}
      />
      <path d="M172 106l14 14" stroke={TEAL} strokeWidth="2" strokeLinecap="round" />
      <path d="M180 114l10 10" stroke={LIME} strokeWidth="2" strokeLinecap="round" />
      <circle cx="196" cy="52" r="5" fill={LIME} />
      <circle cx="34" cy="140" r="4" fill={LIME} opacity="0.6" />
    </Frame>
  );
}

/* -------------------------------------------------------------------------- */
/* no-messages                                                                */
/* -------------------------------------------------------------------------- */
export function NoMessagesIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <path
        d="M46 48h84a16 16 0 0 1 16 16v34a16 16 0 0 1-16 16H78l-20 16v-16h-12a16 16 0 0 1-16-16V64a16 16 0 0 1 16-16Z"
        fill={BEIGE}
      />
      <circle cx="70" cy="81" r="5" fill={INK_MUTED} />
      <circle cx="88" cy="81" r="5" fill={INK_MUTED} />
      <circle cx="106" cy="81" r="5" fill={INK_MUTED} opacity="0.5" />
      <path
        d="M142 32h54a14 14 0 0 1 14 14v26a14 14 0 0 1-14 14h-6v14l-16-14h-32a14 14 0 0 1-14-14V46a14 14 0 0 1 14-14Z"
        fill={TEAL}
      />
      <rect x="152" y="47" width="44" height="5" rx="2.5" fill={WHITE} opacity="0.85" />
      <rect x="152" y="59" width="30" height="5" rx="2.5" fill={WHITE} opacity="0.55" />
      <circle cx="62" cy="132" r="7" fill={LIME} />
      <circle cx="188" cy="118" r="4" fill={LIME} />
      <path d="M172 134h22" stroke={LIME} strokeWidth="2" strokeLinecap="round" />
      <path d="M40 112v14" stroke={TEAL} strokeWidth="2" strokeLinecap="round" opacity="0.35" />
    </Frame>
  );
}

/* -------------------------------------------------------------------------- */
/* no-orders                                                                  */
/* -------------------------------------------------------------------------- */
export function NoOrdersIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <rect x="42" y="118" width="156" height="8" rx="4" fill={BEIGE} />
      <path d="M70 78h100v40H70z" fill={TEAL} />
      <path d="M70 78h100l-12-18H82L70 78Z" fill={TEAL} opacity="0.86" />
      <path d="M110 60h20v58h-20z" fill={BEIGE} />
      <path d="M110 60h20v10h-20z" fill={LIME} />
      <rect
        x="140"
        y="26"
        width="56"
        height="42"
        rx="6"
        fill={WHITE}
        stroke={BEIGE}
        strokeWidth="2"
      />
      <rect x="150" y="38" width="34" height="4" rx="2" fill={INK_MUTED} />
      <rect x="150" y="48" width="24" height="4" rx="2" fill={INK_MUTED} opacity="0.6" />
      <rect x="150" y="58" width="28" height="4" rx="2" fill={INK_MUTED} opacity="0.4" />
      <circle cx="62" cy="52" r="6" fill={LIME} />
      <path d="M52 100c0-5 4-9 9-9" stroke={LIME} strokeWidth="2" strokeLinecap="round" />
    </Frame>
  );
}

/* -------------------------------------------------------------------------- */
/* empty-cart                                                                 */
/* -------------------------------------------------------------------------- */
export function EmptyCartIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <path
        d="M54 54h22l14 58h74"
        stroke={TEAL}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M82 70h96l-12 42H90L82 70Z" fill={BEIGE} />
      <path d="M78 70h100l-12 42H86L78 70Z" fill={TEAL} opacity="0.9" />
      <path
        d="M96 82v20M116 82v20M136 82v20M156 82v20"
        stroke={WHITE}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.55"
      />
      <circle cx="104" cy="132" r="9" fill={TEAL} />
      <circle cx="160" cy="132" r="9" fill={TEAL} />
      <circle cx="104" cy="132" r="3" fill={WHITE} />
      <circle cx="160" cy="132" r="3" fill={WHITE} />
      <path d="M170 40l22 6-16 18-8-16 2-8Z" fill={LIME} />
      <circle cx="40" cy="110" r="4" fill={LIME} />
    </Frame>
  );
}

/* -------------------------------------------------------------------------- */
/* offline                                                                    */
/* -------------------------------------------------------------------------- */
export function OfflineIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <path d="M78 118a26 26 0 0 1-2-52 34 34 0 0 1 64-6 28 28 0 0 1 20 58H78Z" fill={BEIGE} />
      <path
        d="M96 96a22 22 0 0 1 32 0"
        stroke={TEAL}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.45"
      />
      <path
        d="M104 82a34 34 0 0 1 48 0"
        stroke={TEAL}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.25"
      />
      <circle cx="112" cy="112" r="7" fill={TEAL} />
      <path d="M84 60l72 60" stroke={LIME} strokeWidth="2" strokeLinecap="round" />
      <circle cx="196" cy="58" r="5" fill={LIME} />
      <path
        d="M44 68h16M52 60v16"
        stroke={LIME}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.6"
      />
    </Frame>
  );
}

/* -------------------------------------------------------------------------- */
/* error                                                                      */
/* -------------------------------------------------------------------------- */
export function ErrorIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <rect x="88" y="30" width="64" height="72" rx="18" fill={BEIGE} />
      <rect x="112" y="46" width="16" height="30" rx="8" fill={TEAL} />
      <circle cx="120" cy="86" r="5" fill={TEAL} />
      <path d="M88 96h-18M170 96h-18" stroke={TEAL} strokeWidth="2" strokeLinecap="round" />
      <path d="M70 74l-18 18M52 74l18 18" stroke={LIME} strokeWidth="2" strokeLinecap="round" />
      <path
        d="M188 74l-18 18M170 74l18 18"
        stroke={LIME}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.55"
      />
      <rect x="104" y="122" width="32" height="8" rx="4" fill={TEAL} />
      <circle cx="62" cy="132" r="4" fill={LIME} opacity="0.7" />
      <circle cx="182" cy="132" r="4" fill={LIME} opacity="0.7" />
    </Frame>
  );
}

/* -------------------------------------------------------------------------- */
/* no-bookings                                                                */
/* -------------------------------------------------------------------------- */
export function NoBookingsIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <rect x="56" y="42" width="128" height="106" rx="14" fill={BEIGE} />
      <path d="M56 70h128" stroke={WHITE} strokeWidth="2" opacity="0.8" />
      <rect x="56" y="42" width="128" height="28" rx="14" fill={TEAL} />
      <rect x="56" y="56" width="128" height="14" fill={TEAL} />
      <rect x="82" y="30" width="8" height="24" rx="4" fill={WHITE} />
      <rect x="150" y="30" width="8" height="24" rx="4" fill={WHITE} />
      <rect x="74" y="86" width="26" height="20" rx="6" fill={WHITE} opacity="0.75" />
      <rect x="107" y="86" width="26" height="20" rx="6" fill={WHITE} opacity="0.75" />
      <rect x="140" y="86" width="26" height="20" rx="6" fill={WHITE} opacity="0.45" />
      <rect x="74" y="114" width="26" height="20" rx="6" fill={WHITE} opacity="0.45" />
      <path d="M120 121v18M111 130h18" stroke={LIME} strokeWidth="2" strokeLinecap="round" />
      <circle cx="42" cy="60" r="6" fill={LIME} />
      <circle cx="198" cy="128" r="4" fill={LIME} />
    </Frame>
  );
}

/* -------------------------------------------------------------------------- */
/* success                                                                    */
/* -------------------------------------------------------------------------- */
export function SuccessIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <circle cx="120" cy="88" r="46" fill={TEAL} />
      <path
        d="M99 89l14 14 28-30"
        stroke={WHITE}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="120" cy="88" r="58" stroke={TEAL} strokeWidth="2" opacity="0.18" />
      <circle cx="70" cy="42" r="7" fill={LIME} />
      <circle cx="178" cy="56" r="5" fill={LIME} />
      <circle cx="60" cy="128" r="4" fill={LIME} opacity="0.7" />
      <circle cx="186" cy="126" r="6" fill={LIME} opacity="0.85" />
      <path d="M154 32l10 8" stroke={LIME} strokeWidth="2" strokeLinecap="round" />
      <path d="M84 148l12-6" stroke={LIME} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
    </Frame>
  );
}


/* -------------------------------------------------------------------------- */
/* verified-providers                                                         */
/* -------------------------------------------------------------------------- */
export function VerifiedProvidersIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <path
        d="M120 26l52 18v40c0 30-21 54-52 66-31-12-52-36-52-66V44l52-18Z"
        fill={BEIGE}
      />
      <path
        d="M120 42l38 13v29c0 22-15 40-38 50-23-10-38-28-38-50V55l38-13Z"
        fill={TEAL}
      />
      <path
        d="M102 88l13 13 25-27"
        stroke={WHITE}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="182" cy="46" r="12" fill={LIME} />
      <path d="M177 46l4 4 7-8" stroke={WHITE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="56" cy="128" r="5" fill={LIME} opacity="0.7" />
      <circle cx="190" cy="124" r="4" fill={LIME} />
    </Frame>
  );
}

/* -------------------------------------------------------------------------- */
/* integrity-score                                                            */
/* -------------------------------------------------------------------------- */
export function IntegrityScoreIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <circle cx="120" cy="92" r="52" fill={BEIGE} />
      <path
        d="M120 40a52 52 0 1 1-36.8 15.2"
        stroke={TEAL}
        strokeWidth="10"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M120 40a52 52 0 0 1 44.6 25.2"
        stroke={LIME}
        strokeWidth="10"
        strokeLinecap="round"
        fill="none"
      />
      <rect x="100" y="78" width="40" height="8" rx="4" fill={TEAL} />
      <rect x="92" y="94" width="56" height="8" rx="4" fill={TEAL} opacity="0.45" />
      <circle cx="120" cy="92" r="12" fill={WHITE} />
      <path d="M120 84v8l6 4" stroke={TEAL} strokeWidth="2" strokeLinecap="round" />
      <circle cx="70" cy="40" r="6" fill={LIME} />
      <circle cx="186" cy="134" r="4" fill={LIME} opacity="0.7" />
    </Frame>
  );
}

/* -------------------------------------------------------------------------- */
/* resolution                                                                 */
/* -------------------------------------------------------------------------- */
export function ResolutionIllustration(props: IllustrationProps) {
  return (
    <Frame {...props}>
      <rect x="34" y="46" width="98" height="70" rx="14" fill={BEIGE} />
      <path d="M58 66h50M58 82h34M58 98h24" stroke={TEAL} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      <path
        d="M152 58h54a12 12 0 0 1 12 12v34a12 12 0 0 1-12 12h-10l-14 14v-14h-30a12 12 0 0 1-12-12V70a12 12 0 0 1 12-12Z"
        fill={TEAL}
      />
      <path
        d="M164 88l10 10 20-22"
        stroke={WHITE}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="118" cy="132" r="6" fill={LIME} />
      <circle cx="42" cy="132" r="4" fill={LIME} opacity="0.7" />
    </Frame>
  );
}

export const illustrationRegistry = {
  "no-results": NoResultsIllustration,
  "no-messages": NoMessagesIllustration,
  "no-orders": NoOrdersIllustration,
  "empty-cart": EmptyCartIllustration,
  offline: OfflineIllustration,
  error: ErrorIllustration,
  "no-bookings": NoBookingsIllustration,
  success: SuccessIllustration,
  "verified-providers": VerifiedProvidersIllustration,
  "integrity-score": IntegrityScoreIllustration,
  resolution: ResolutionIllustration,
} as const;

export type IllustrationName = keyof typeof illustrationRegistry;

/** Look up an illustration component by name — used by the style guide gallery. */
export function illustrate(name: IllustrationName) {
  return illustrationRegistry[name];
}
