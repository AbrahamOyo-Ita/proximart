"use client";

import { useReducedMotion } from "@proximart/ui";
import { Quote, Sparkles } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";

/**
 * The calm half of the sign-up page.
 *
 * Three short quotes, plainly labelled as sample copy — we do not invent
 * customers. They rotate slowly, and stop rotating (all three at once) under
 * reduced motion so nothing moves without being asked to.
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

  const shown = reduceMotion ? SAMPLE_TESTIMONIALS : [SAMPLE_TESTIMONIALS[index]!];

  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-teal-600 p-10 lg:flex">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -right-16 size-72 rounded-full bg-lime-500/15" />
        <div className="absolute -bottom-32 -left-24 size-96 rounded-full bg-lime-200/10" />
      </div>

      <div className="relative flex flex-col gap-6">
        <p className="flex items-center gap-2 text-caption font-medium tracking-wide text-lime-200 uppercase">
          <Sparkles aria-hidden="true" className="size-4" strokeWidth={2} />
          Calabar &amp; Uyo
        </p>
        <h2 className="max-w-[22ch] text-h1 font-semibold text-pretty text-white">
          Trusted people, a short walk away.
        </h2>
        <p className="max-w-[38ch] text-body text-white/80">
          Book a professional, shop a store you can walk to, rent what you need for the weekend — and
          pay in naira, on your terms.
        </p>
      </div>

      <figure className="relative overflow-hidden rounded-xl border border-white/15 bg-beige">
        <Image
          src="/images/hero-market.svg"
          alt="A street market in Calabar: a stall with an awning, a vendor, a professional with tools and a delivery rider."
          width={880}
          height={720}
          className="h-auto w-full"
          priority={false}
        />
      </figure>

      <div className="relative flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-caption font-medium tracking-wide text-lime-200 uppercase">
            What people say
          </p>
          <span className="rounded-full border border-white/25 px-2 py-0.5 text-caption text-white/70">
            Sample copy
          </span>
        </div>

        <ul className="flex flex-col gap-3">
          {shown.map((item) => (
            <li key={item.name} className="flex flex-col gap-2 rounded-lg bg-white/10 p-4">
              <Quote aria-hidden="true" className="size-5 text-lime-200" strokeWidth={1.75} />
              <blockquote className="text-body-sm text-pretty text-white">{item.quote}</blockquote>
              <figcaption className="text-caption text-white/70">
                {item.name} · {item.detail}
              </figcaption>
            </li>
          ))}
        </ul>

        {!reduceMotion ? (
          <div className="flex gap-1.5" aria-hidden="true">
            {SAMPLE_TESTIMONIALS.map((item, dotIndex) => (
              <span
                key={item.name}
                className={
                  dotIndex === index
                    ? "h-1 w-6 rounded-full bg-lime-200"
                    : "h-1 w-2 rounded-full bg-white/35"
                }
              />
            ))}
          </div>
        ) : null}
      </div>
    </aside>
  );
}
