"use client";

import { EASE_IN_OUT, EASE_OUT, cn, useReducedMotion } from "@proximart/ui";
import { AnimatePresence, motion } from "motion/react";
import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useUiStore } from "@/stores/ui-store";
import { track } from "@/lib/analytics";
import { HeroMap } from "./hero-map";
import { HeroSearch } from "./hero-search";
import { SCENES, SCENE_CYCLE_MS, defaultValues, type Scene, type SceneId } from "./landing-scenes";
import { useSceneNodes } from "./use-scene-nodes";

const COUNT = SCENES.length;

/**
 * The landing hero.
 *
 * Six scenes — professionals, used items, rentals, spaces, stores, Pay — each
 * with its own headline, picture, search fields and map pins. They rotate every
 * 7s and stop for hover, keyboard focus, typing, a hidden tab, a pin click, the
 * pause button and reduced motion (WCAG 2.2.2).
 *
 * Every scene's text is stacked in the same grid cell, so the tallest one sets
 * the height and rotating never moves the search bar or the map.
 */
export function LandingHero() {
  const reduceMotion = useReducedMotion();
  const citySlug = useUiStore((state) => state.citySlug);
  const setCity = useUiStore((state) => state.setCity);
  const nodes = useSceneNodes(citySlug);

  const [index, setIndex] = useState(0);
  const [values, setValues] = useState<Record<SceneId, Record<string, string>>>(() =>
    Object.fromEntries(SCENES.map((scene) => [scene.id, defaultValues(scene)])) as Record<
      SceneId,
      Record<string, string>
    >,
  );
  const [hovered, setHovered] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [typing, setTyping] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [manual, setManual] = useState(false);

  const scene = SCENES[index] ?? SCENES[0]!;
  const paused = hovered || focusWithin || typing || hidden || userPaused || reduceMotion;

  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => {
      setManual(false);
      setIndex((current) => (current + 1) % COUNT);
    }, SCENE_CYCLE_MS);
    return () => window.clearTimeout(timer);
  }, [paused, index]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const go = (next: number) => {
    setManual(true);
    setIndex(((next % COUNT) + COUNT) % COUNT);
  };

  const onTypingChange = useCallback((value: boolean) => setTyping(value), []);

  return (
    <section
      aria-labelledby="hero-heading"
      aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocusWithin(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusWithin(false);
      }}
      className="relative isolate overflow-hidden bg-surface"
    >
      <MapBackdrop city={citySlug} />

      <div className="pm-container relative flex flex-col items-center pt-10 text-center sm:pt-16">
        <Link
          href="/#about"
          className="group inline-flex h-9 items-center gap-2 rounded-full bg-surface py-1 pr-3.5 pl-1 text-caption font-medium text-ink shadow-sm ring-1 ring-line transition-shadow hover:shadow-md focus-visible:focus-ring focus-visible:outline-none"
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-accent text-surface">
            <scene.icon aria-hidden="true" className="size-3.5" strokeWidth={2} />
          </span>
          What is Proximart?
        </Link>

        {/* Headline — all scenes stacked, one visible. */}
        <h1 id="hero-heading" className="mt-6 grid w-full max-w-[22rem] [grid-template-areas:'stack'] sm:max-w-[40rem] lg:max-w-[52rem]">
          {SCENES.map((entry) =>
            entry.id === scene.id ? null : (
              <span key={entry.id} aria-hidden="true" className="invisible [grid-area:stack]">
                <HeadlineText scene={entry} />
              </span>
            ),
          )}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={scene.id}
              className="[grid-area:stack]"
              initial={reduceMotion ? false : "hidden"}
              animate="show"
              exit={reduceMotion ? undefined : "exit"}
              variants={{
                hidden: { opacity: 0, y: 18, filter: "blur(6px)" },
                show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.55, ease: EASE_OUT } },
                exit: { opacity: 0, y: -12, filter: "blur(4px)", transition: { duration: 0.25, ease: EASE_IN_OUT } },
              }}
            >
              <HeadlineText scene={scene} />
            </motion.span>
          </AnimatePresence>
        </h1>

        <div className="mt-5 grid w-full max-w-[52ch] [grid-template-areas:'stack']">
          {SCENES.map((entry) => (
            <motion.p
              key={entry.id}
              aria-hidden={entry.id !== scene.id || undefined}
              initial={false}
              animate={{ opacity: entry.id === scene.id ? 1 : 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.4, delay: entry.id === scene.id && !reduceMotion ? 0.12 : 0 }}
              className={cn(
                "text-body text-pretty text-ink-muted [grid-area:stack] sm:text-body-lg",
                entry.id !== scene.id && "pointer-events-none select-none",
              )}
            >
              {entry.description}
            </motion.p>
          ))}
        </div>

        <div className="mt-8 w-full sm:mt-10">
          <HeroSearch
            scene={scene}
            values={values[scene.id]}
            onValueChange={(fieldId, value) =>
              setValues((current) => ({ ...current, [scene.id]: { ...current[scene.id], [fieldId]: value } }))
            }
            city={citySlug}
            onCityChange={(city) => {
              setCity(city);
              track({ name: "city_changed", city });
            }}
            onTypingChange={onTypingChange}
          />
        </div>

        {/* Scene controls */}
        <div className="mt-4 flex items-center gap-1" role="group" aria-label="Hero scenes">
          {SCENES.map((entry, entryIndex) => {
            const active = entryIndex === index;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => go(entryIndex)}
                aria-label={`Show ${entry.label}`}
                aria-current={active ? "true" : undefined}
                className="group flex h-11 w-7 items-center justify-center rounded-full focus-visible:focus-ring focus-visible:outline-none"
              >
                <span
                  className={cn(
                    "relative block h-1.5 overflow-hidden rounded-full transition-all duration-[var(--duration-base)]",
                    active ? "w-6 bg-line" : "w-1.5 bg-line-strong/40 group-hover:bg-line-strong",
                  )}
                >
                  {active ? (
                    <motion.span
                      key={`${entry.id}-${paused}`}
                      className="absolute inset-y-0 left-0 bg-ink"
                      initial={{ width: paused ? "100%" : "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: paused ? 0 : SCENE_CYCLE_MS / 1000, ease: "linear" }}
                    />
                  ) : null}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setUserPaused((current) => !current)}
            aria-label={userPaused ? "Resume rotation" : "Pause rotation"}
            className="ml-1 flex size-11 items-center justify-center rounded-full text-ink-muted transition-colors hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
          >
            {userPaused ? (
              <Play aria-hidden="true" className="size-3.5" strokeWidth={2} />
            ) : (
              <Pause aria-hidden="true" className="size-3.5" strokeWidth={2} />
            )}
          </button>
        </div>

        <p aria-live={manual ? "polite" : "off"} className="sr-only">
          {manual ? `${scene.label}: ${scene.before} ${scene.after}` : ""}
        </p>
      </div>

      <div className="pm-container relative">
        <HeroMap
          city={citySlug}
          data={nodes[scene.id]}
          noun={scene.noun}
          onInteract={() => setUserPaused(true)}
        />
      </div>
    </section>
  );
}

function HeadlineText({ scene }: { scene: Scene }) {
  const [first, ...rest] = scene.after.split(" ");
  return (
    <span className="block text-[clamp(2.125rem,1.1rem+3.9vw,4.125rem)] leading-[1.06] font-medium tracking-[-0.04em] text-balance text-ink">
      {scene.before}{" "}
      <span className="whitespace-nowrap">
        {first}
        <span
          aria-hidden="true"
          className="mx-[0.18em] inline-block h-[0.82em] w-[1.6em] translate-y-[0.08em] overflow-hidden rounded-full align-baseline shadow-sm ring-2 ring-surface"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- local SVG, see AGENTS.md § Images */}
          <img src={scene.art} alt="" className="size-full scale-125 object-cover" draggable={false} />
        </span>
      </span>
      {rest.join(" ")}
    </span>
  );
}

/** The illustrated city map, faded out towards the headline so text stays crisp. */
function MapBackdrop({ city }: { city: "calabar" | "uyo" }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <AnimatePresence initial={false}>
        <motion.div
          key={city}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          // Natural scale (1600px wide), anchored to the bottom: streets stay
          // fine-grained like a real map instead of being blown up to fill.
          style={{ backgroundImage: `url(/images/maps/${city}.svg)` }}
          className="absolute inset-0 bg-[length:max(1600px,100%)_auto] bg-bottom bg-no-repeat opacity-90 [mask-image:linear-gradient(to_bottom,transparent_0%,transparent_18%,black_52%,black_92%,transparent_100%)]"
        />
      </AnimatePresence>
      {/* A soft white pool behind the headline and search. */}
      <div className="absolute inset-x-0 top-0 h-[58%] bg-[radial-gradient(ellipse_60%_80%_at_50%_30%,var(--surface)_40%,transparent_100%)]" />
    </div>
  );
}
