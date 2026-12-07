"use client";

import { useReducedMotion } from "@proximart/ui";
import { animate, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * Four numbers, each one a promise the product already makes elsewhere —
 * no invented totals. They count up once when the row scrolls into view.
 */
const STATS = [
  { value: 6, prefix: "", suffix: "", label: ["Services", "in one account"] },
  { value: 92, prefix: "", suffix: "%", label: ["Of every job", "kept by the provider"] },
  { value: 2, prefix: "", suffix: " days", label: ["To settle", "a dispute, at most"] },
  { value: 0, prefix: "₦", suffix: "", label: ["To browse", "or list an item"] },
] as const;

export function StatsBand() {
  const ref = useRef<HTMLDListElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -80px 0px" });

  return (
    <section aria-label="Proximart in numbers" className="border-y border-line bg-surface">
      <div className="pm-container">
        <dl ref={ref} className="grid grid-cols-2 lg:grid-cols-4">
          {STATS.map((stat, index) => (
            <div
              key={stat.label.join(" ")}
              className={
                "flex items-center gap-3 py-7 sm:py-9 " +
                (index % 2 === 1 ? "pl-4 sm:pl-8 " : "") +
                (index >= 2 ? "border-t border-line lg:border-t-0 " : "") +
                (index > 0 ? "lg:border-l lg:border-line lg:pl-8" : "")
              }
            >
              <dt className="order-2 text-caption leading-[1.35] font-medium tracking-[0.06em] text-ink-muted uppercase">
                {stat.label[0]}
                <br />
                {stat.label[1]}
              </dt>
              <dd className="order-1 whitespace-nowrap text-[clamp(1.875rem,1.3rem+1.9vw,2.75rem)] leading-none font-medium tracking-[-0.04em] text-ink tabular">
                <CountUp to={stat.value} prefix={stat.prefix} suffix={stat.suffix} run={inView} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function CountUp({
  to,
  prefix,
  suffix,
  run,
}: {
  to: number;
  prefix: string;
  suffix: string;
  run: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(to);
  const started = useRef(false);

  // Off screen on the client: park at zero so the count is seen from the start.
  useEffect(() => {
    if (!run && !started.current && !reduceMotion) setValue(0);
  }, [run, reduceMotion]);

  useEffect(() => {
    if (!run || started.current || reduceMotion || to === 0) return;
    started.current = true;
    const controls = animate(0, to, {
      duration: 1.4,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setValue(Math.round(latest)),
    });
    return () => controls.stop();
  }, [run, reduceMotion, to]);

  // Before the row is seen the final number is rendered (SSR, no-JS, screen
  // readers); the count starts from zero only once it is actually on screen.
  return (
    <>
      {prefix}
      {value}
      {suffix}
    </>
  );
}
