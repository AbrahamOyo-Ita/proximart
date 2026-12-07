"use client";

import { EASE_OUT, useReducedMotion } from "@proximart/ui";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

/**
 * Three short quotes, plainly labelled as sample copy — we do not invent
 * customers.
 */
export const SAMPLE_TESTIMONIALS = [
  {
    quote:
      "I found someone to fix my generator the same afternoon I looked. I did not have to call three numbers first.",
    name: "Eme",
    detail: "Homeowner, Uyo",
  },
  {
    quote:
      "The price I agreed on is the price I paid. That sounds small until you have been on the other apps.",
    name: "Tunde",
    detail: "Photographer, Calabar",
  },
  {
    quote:
      "My shop is online without me learning anything new. Orders come in, I deliver, the money lands.",
    name: "Ngozi",
    detail: "Store owner, Calabar",
  },
] as const;

const PROMISES = [
  { number: "01", label: "Every provider checked" },
  { number: "02", label: "Money held until it is done" },
  { number: "03", label: "A person reads every dispute" },
] as const;

/**
 * The calm half of the auth screens: one large statement, one quote at a time,
 * three promises. Quotes rotate every 7s and stop under reduced motion, where
 * the first one simply stays. White on brand teal is 10.36:1; muted lines are
 * white at 72% (6.4:1).
 */
export function BrandPanel() {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % SAMPLE_TESTIMONIALS.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  const quote = SAMPLE_TESTIMONIALS[index] ?? SAMPLE_TESTIMONIALS[0];

  return (
    <aside className="relative isolate m-3 hidden flex-col justify-between overflow-hidden rounded-2xl bg-brand p-10 text-white lg:flex xl:p-14">
      <div aria-hidden="true" className="pm-grid-lines-inverse absolute inset-0 -z-10" />

      <div className="flex flex-col gap-6">
        <p className="pm-eyebrow text-lime-200">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-lime" />
          Calabar · Uyo
        </p>
        <h2 className="max-w-[16ch] text-display text-balance text-white">
          Trusted people, a short walk away.
        </h2>
      </div>

      <figure className="flex flex-col gap-5 py-10">
        <div className="flex items-center justify-between gap-3">
          <span aria-hidden="true" className="h-px w-10 bg-lime-200" />
          <span className="rounded-full border border-white/25 px-2.5 py-0.5 text-caption text-white/72">
            Sample copy
          </span>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={quote.name}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.45, ease: EASE_OUT }}
            className="flex min-h-[11rem] flex-col gap-4"
          >
            <blockquote className="max-w-[30ch] text-h3 font-medium text-pretty text-white">
              “{quote.quote}”
            </blockquote>
            <figcaption className="text-body-sm text-white/72">
              <span className="font-medium text-white">{quote.name}</span> · {quote.detail}
            </figcaption>
          </motion.div>
        </AnimatePresence>
        {!reduceMotion ? (
          <div className="flex gap-1.5" aria-hidden="true">
            {SAMPLE_TESTIMONIALS.map((item, dotIndex) => (
              <span
                key={item.name}
                className={
                  dotIndex === index
                    ? "h-0.5 w-8 rounded-full bg-white transition-all duration-500"
                    : "h-0.5 w-4 rounded-full bg-white/30 transition-all duration-500"
                }
              />
            ))}
          </div>
        ) : null}
      </figure>

      <ul className="grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
        {PROMISES.map((promise) => (
          <li key={promise.number} className="flex flex-col gap-1.5">
            <span className="text-caption text-lime-200 tabular">{promise.number}</span>
            <span className="text-body-sm text-pretty text-white/85">{promise.label}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
