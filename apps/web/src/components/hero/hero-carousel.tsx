"use client";

import {
  EASE_IN_OUT,
  EASE_OUT,
  IconButton,
  cn,
  useReducedMotion,
} from "@proximart/ui";
import { AnimatePresence, motion, type PanInfo } from "motion/react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  LifeBuoy,
  Lock,
  Pause,
  Play,
  ShieldCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { HERO_SLIDES, HERO_TRUST, type HeroCta, type HeroSlide } from "./hero-slides";
import { HeroDrift, HeroSlideImage } from "./hero-media";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { HeroSearchField } from "@/components/search/search-field";
import { track } from "@/lib/analytics";

const SLIDE_COUNT = HERO_SLIDES.length;
const CYCLE_MS = 6500;

const TRUST_ICONS = {
  shield: ShieldCheck,
  lock: Lock,
  lifebuoy: LifeBuoy,
} as const;

/**
 * The homepage hero.
 *
 * Six slides, one idea each: the thing you need is already near you, and
 * Proximart is how you check it is safe. Autoplay every 6.5s, paused by hover,
 * by keyboard focus, by a hidden tab and by the pause button; disabled entirely
 * under reduced motion, where the controls still work.
 *
 * Layout is a two-column grid from `lg` with the image first in the DOM on
 * phones (so it is above the fold and is the LCP element). Heights are reserved
 * per element so a longer headline never moves the page.
 */
export function HeroCarousel({ heroImages }: { heroImages: Record<string, boolean> }) {
  const reduceMotion = useReducedMotion();
  const router = useRouter();
  const requireAuth = useRequireAuth();

  const [index, setIndex] = useState(0);
  const [manual, setManual] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [documentHidden, setDocumentHidden] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  const elapsedRef = useRef(0);
  const startedRef = useRef<number | null>(null);

  const paused = hovered || focusWithin || documentHidden || userPaused || reduceMotion;
  const slide = HERO_SLIDES[index] ?? HERO_SLIDES[0]!;
  // The live region speaks only when a person changed the slide, never on autoplay.
  const announcement = manual ? `${index + 1} of ${SLIDE_COUNT}: ${slide.headline}` : "";

  const go = useCallback((next: number, isManual: boolean) => {
    elapsedRef.current = 0;
    startedRef.current = null;
    setIndex(((next % SLIDE_COUNT) + SLIDE_COUNT) % SLIDE_COUNT);
    setManual(isManual);
  }, []);

  /** Autoplay with pause-aware timing: the timer and the CSS bar freeze together. */
  useEffect(() => {
    if (paused) {
      if (startedRef.current !== null) {
        elapsedRef.current += Date.now() - startedRef.current;
        startedRef.current = null;
      }
      return;
    }

    startedRef.current = Date.now();
    const remaining = Math.max(400, CYCLE_MS - elapsedRef.current);
    const timer = window.setTimeout(() => {
      track({ name: "hero_slide_viewed", index: (index + 1) % SLIDE_COUNT });
      go(index + 1, false);
    }, remaining);

    return () => {
      window.clearTimeout(timer);
      if (startedRef.current !== null) {
        elapsedRef.current += Date.now() - startedRef.current;
        startedRef.current = null;
      }
    };
  }, [paused, index, go]);

  /** Stop the carousel when the tab is not visible — nobody is watching. */
  useEffect(() => {
    const onVisibility = () => setDocumentHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  /** Warm the next photograph so the crossfade is never a blank frame. */
  useEffect(() => {
    const next = HERO_SLIDES[(index + 1) % SLIDE_COUNT];
    if (!next || !heroImages[next.id]) return;
    const preload = new window.Image();
    preload.src = next.image.src;
  }, [index, heroImages]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      go(index + 1, true);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(index - 1, true);
    }
  };

  const onDragEnd = (_event: unknown, info: PanInfo) => {
    if (info.offset.x < -64) go(index + 1, true);
    else if (info.offset.x > 64) go(index - 1, true);
  };

  const runCta = (cta: HeroCta) => {
    if (cta.kind === "link") {
      router.push(cta.href);
      return;
    }
    const { intent } = cta;
    requireAuth(intent, () => router.push(intent.next ?? "/home"));
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="What you can do on Proximart"
      onKeyDown={onKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocusWithin(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocusWithin(false);
        }
      }}
      className="relative overflow-hidden bg-canvas"
    >
      <div className="pm-container relative flex flex-col gap-3 pt-3 pb-5 sm:gap-4 lg:min-h-[calc(100svh-var(--header-height))] lg:max-h-[760px] lg:justify-center lg:py-10">
        <motion.div
          drag={reduceMotion ? false : "x"}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.12}
          onDragEnd={onDragEnd}
          className="grid touch-pan-y items-center gap-5 lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)] lg:gap-12"
        >
          {/* Image — first in the DOM so it leads on phones and in the LCP. */}
          <div
            aria-hidden="true"
            className="relative order-1 aspect-[4/3] w-full lg:order-2 lg:aspect-[11/9] lg:max-h-[560px]"
          >
            <div className="pm-hero-glow pointer-events-none absolute -inset-6 opacity-[0.45] sm:-inset-10" />
            <div className="relative size-full overflow-hidden rounded-xl shadow-md">
              <AnimatePresence initial={false}>
                <motion.div
                  key={slide.id}
                  className="absolute inset-0"
                  initial={{ opacity: 0, scale: reduceMotion ? 1 : 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{
                    duration: reduceMotion ? 0 : 1.2,
                    ease: EASE_OUT,
                  }}
                >
                  <HeroDrift active={!reduceMotion && !paused}>
                    <HeroSlideImage
                      slide={slide}
                      hasImage={Boolean(heroImages[slide.id])}
                      priority={index === 0}
                    />
                  </HeroDrift>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Content */}
          <div className="order-2 flex min-w-0 flex-col gap-4 lg:order-1 lg:gap-5">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={slide.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${SLIDE_COUNT}`}
                variants={reduceMotion ? instantContainer : staggeredContainer}
                initial="hidden"
                animate="show"
                exit="exit"
                className="flex flex-col gap-4 lg:gap-5"
              >
                <motion.p
                  variants={reduceMotion ? instantItem : item}
                  className="flex w-fit items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-caption font-medium text-brand"
                >
                  <slide.icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  {slide.eyebrow}
                </motion.p>

                <MaskedHeadline slide={slide} reduceMotion={reduceMotion} />

                <motion.p
                  variants={reduceMotion ? instantItem : item}
                  className="max-w-[52ch] text-body text-pretty text-ink-muted lg:text-body-lg"
                >
                  {slide.description}
                </motion.p>

                <motion.div
                  variants={reduceMotion ? instantItem : item}
                  className="flex flex-col gap-2 sm:flex-row sm:items-center"
                >
                  <button
                    type="button"
                    onClick={() => runCta(slide.primary)}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-brand px-5 text-body font-medium text-white shadow-sm transition-colors duration-[var(--duration-fast)] hover:bg-teal-500 focus-visible:focus-ring-inverse focus-visible:outline-none active:bg-brand-pressed sm:h-13 sm:px-6"
                  >
                    {slide.primary.label}
                    <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() => runCta(slide.secondary)}
                    className="inline-flex h-12 items-center justify-center rounded-md border border-line-strong bg-surface px-5 text-body font-medium text-ink transition-colors duration-[var(--duration-fast)] hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none sm:h-13 sm:px-6"
                  >
                    {slide.secondary.label}
                  </button>
                </motion.div>

                <motion.ul
                  variants={reduceMotion ? instantItem : item}
                  className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2"
                >
                  {HERO_TRUST.map((item) => {
                    const Icon = TRUST_ICONS[item.icon];
                    return (
                      <li
                        key={item.label}
                        className="inline-flex items-center gap-1.5 text-caption text-ink-muted"
                      >
                        <Icon aria-hidden="true" className="size-4 text-brand" strokeWidth={1.75} />
                        {item.label}
                      </li>
                    );
                  })}
                </motion.ul>
              </motion.div>
            </AnimatePresence>

            {/* Search sits under the buttons on desktop and never animates with
                the slide: a field that fades in and out every 6.5s is unusable. */}
            <div className="hidden lg:block">
              <HeroSearchField />
            </div>
          </div>
        </motion.div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <div className="flex flex-1 items-center gap-1.5" role="group" aria-label="Hero slides">
            {HERO_SLIDES.map((entry, entryIndex) => {
              const isActive = entryIndex === index;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => go(entryIndex, true)}
                  aria-label={`Slide ${entryIndex + 1}: ${entry.eyebrow}`}
                  aria-current={isActive ? "true" : undefined}
                  className="group flex h-11 flex-1 items-center focus-visible:focus-ring focus-visible:rounded-full focus-visible:outline-none"
                >
                  <span
                    className={cn(
                      "relative h-1.5 w-full overflow-hidden rounded-full transition-colors duration-[var(--duration-fast)]",
                      isActive ? "bg-teal-100" : "bg-line group-hover:bg-line-strong/40",
                    )}
                  >
                    {isActive ? (
                      <span
                        key={`${entryIndex}-${paused ? "paused" : "running"}`}
                        className="pm-hero-progress"
                        style={{
                          animationPlayState: paused ? "paused" : "running",
                        }}
                      />
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <IconButton
              aria-label="Previous slide"
              icon={ChevronLeft}
              variant="ghost"
              size="sm"
              onClick={() => go(index - 1, true)}
              className="hidden sm:flex"
            />
            <IconButton
              aria-label="Next slide"
              icon={ChevronRight}
              variant="ghost"
              size="sm"
              onClick={() => go(index + 1, true)}
              className="hidden sm:flex"
            />
            <IconButton
              aria-label={userPaused ? "Resume slideshow" : "Pause slideshow"}
              icon={userPaused ? Play : Pause}
              variant="ghost"
              size="sm"
              onClick={() => setUserPaused((current) => !current)}
            />
          </div>
        </div>

        <p aria-live={manual ? "polite" : "off"} className="sr-only">
          {announcement}
        </p>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Headline                                                                   */
/* -------------------------------------------------------------------------- */

const staggeredContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
  exit: { transition: { staggerChildren: 0.04 } },
};

const instantContainer = {
  hidden: {},
  show: {},
  exit: {},
};

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } },
  exit: { opacity: 0, y: -12, transition: { duration: 0.22, ease: EASE_IN_OUT } },
};

const instantItem = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0 } },
  exit: { opacity: 0, transition: { duration: 0 } },
};

const riseWord = {
  hidden: { y: "110%" },
  show: { y: "0%", transition: { duration: 0.55, ease: EASE_OUT } },
  exit: { y: "-110%", transition: { duration: 0.25, ease: EASE_IN_OUT } },
};

const instantWord = {
  hidden: { y: "0%" },
  show: { y: "0%" },
  exit: { y: "0%" },
};

/**
 * Headline with a per-word mask reveal. The highlighted word is set in the
 * darker end of the orange scale (#D94C00 = 3.96:1 on canvas) because the vivid
 * brand orange measures 2.89:1 — under the 3:1 that WCAG asks even of 46px
 * text. The underline keeps the vivid orange: it is decoration, not text.
 */
function MaskedHeadline({ slide, reduceMotion }: { slide: HeroSlide; reduceMotion: boolean }) {
  const words = slide.headline.split(" ");
  const highlightKey = slide.highlight.replace(/[.,!?]/g, "").toLowerCase();

  return (
    <h1 className="font-display text-[clamp(1.9rem,1.1rem+2.6vw,2.875rem)] leading-[1.06] font-bold tracking-[-0.02em] text-balance text-ink">
      {words.map((word, position) => {
        const clean = word.replace(/[.,!?]/g, "").toLowerCase();
        const isHighlight = clean === highlightKey;
        return (
          <span
            // Word order is stable for a given slide, so index is a safe key.
            key={`${word}-${position}`}
            className="relative mr-[0.26em] inline-block overflow-hidden pb-[0.08em] align-bottom"
          >
            <motion.span
              variants={reduceMotion ? instantWord : riseWord}
              className={cn("inline-block", isHighlight && "relative text-orange-600")}
            >
              {word}
              {isHighlight ? (
                <motion.svg
                  aria-hidden="true"
                  viewBox="0 0 120 10"
                  preserveAspectRatio="none"
                  className="absolute inset-x-0 -bottom-1 h-[0.18em] w-full overflow-visible"
                  initial={reduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.45, duration: 0.2 }}
                >
                  <motion.path
                    d="M3 6.5C26 2.8 62 2.2 117 5.6"
                    fill="none"
                    stroke="var(--brand-orange)"
                    strokeWidth={3}
                    strokeLinecap="round"
                    initial={reduceMotion ? false : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ delay: 0.45, duration: 0.65, ease: "easeInOut" }}
                  />
                </motion.svg>
              ) : null}
            </motion.span>
          </span>
        );
      })}
    </h1>
  );
}
