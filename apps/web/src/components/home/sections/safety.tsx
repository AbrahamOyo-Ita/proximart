"use client";

import {
  EASE_OUT,
  IntegrityScore,
  SegmentedControl,
  VerificationList,
  useReducedMotion,
} from "@proximart/ui";
import { motion } from "motion/react";
import { Gauge, LifeBuoy, ShieldCheck, type LucideIcon } from "lucide-react";
import { useState } from "react";
import type { VerificationLevel } from "@proximart/shared";
import { Reveal } from "../section-header";

const SCORE_STEPS = [
  { value: "32", label: "New", score: 32 },
  { value: "58", label: "Building", score: 58 },
  { value: "74", label: "Good", score: 74 },
  { value: "91", label: "Excellent", score: 91 },
] as const;

type StepValue = (typeof SCORE_STEPS)[number]["value"];

const VERIFICATION_LEVELS: VerificationLevel[] = ["identity", "business", "field"];

/**
 * Three promises, each with the mechanism behind it, set as a numbered list
 * beside a large heading. The Integrity Score is a live demo rather than a
 * screenshot: move the band and the ring moves, so the page explains the
 * product by behaving like it.
 */
export function SafetySection() {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState<StepValue>("74");
  const current = SCORE_STEPS.find((entry) => entry.value === step) ?? SCORE_STEPS[2];
  return (
    <section id="safety" aria-labelledby="safety-heading" className="pm-container pm-section">
      <div className="grid gap-10 border-t border-line pt-10 md:pt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <Reveal className="lg:sticky lg:top-[calc(var(--header-height)+96px)] lg:self-start">
          <div className="flex flex-col gap-4">
            <p className="pm-eyebrow text-ink-muted">Trust</p>
            <h2 id="safety-heading" className="text-h1 text-balance text-ink">
              How Proximart keeps you safe
            </h2>
            <p className="max-w-[42ch] text-body text-pretty text-ink-muted">
              Three things have to be true before money moves: the person is real, the record
              travels with them, and someone answers when a job goes wrong.
            </p>
          </div>
        </Reveal>

        <ol className="flex flex-col">
          <li className={rowClass}>
            <Reveal index={0} className="flex flex-col gap-4">
              <RowHead number="01" icon={ShieldCheck} title="Verified providers" />
              <p className={bodyClass}>
                A government ID, a home or workshop address, and two references — checked before a
                badge appears. Every badge lists exactly what was checked.
              </p>
              <VerificationList levels={VERIFICATION_LEVELS} max={3} />
            </Reveal>
          </li>

          <li className={rowClass}>
            <Reveal index={1} className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-4">
                <RowHead number="02" icon={Gauge} title="Integrity Score" />
                <motion.div
                  key={current.value}
                  initial={reduceMotion ? false : { scale: 0.94, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.24, ease: EASE_OUT }}
                  className="flex shrink-0 items-center gap-3"
                >
                  <span className="text-body-sm font-medium text-ink">{current.label}</span>
                  <IntegrityScore score={current.score} size="lg" compact />
                </motion.div>
              </div>
              <p className={bodyClass}>
                Built from completed jobs, review consistency, response time and how disputes end.
                It falls when a provider lets people down — that is the point.
              </p>
              <div className="max-w-md">
                <SegmentedControl
                  label="Preview an Integrity Score"
                  options={SCORE_STEPS.map((entry) => ({ value: entry.value, label: entry.label }))}
                  value={step}
                  onValueChange={setStep}
                  size="sm"
                  fullWidth
                />
                <span className="sr-only" aria-live="polite">
                  {`Integrity Score ${current.score}, ${current.label}`}
                </span>
              </div>
            </Reveal>
          </li>

          <li className={rowClass}>
            <Reveal index={2} className="flex flex-col gap-4">
              <RowHead number="03" icon={LifeBuoy} title="Resolution Centre" />
              <p className={bodyClass}>
                Money paid through Proximart is held until the job is confirmed. If something goes
                wrong, a person reads the evidence and decides within two working days.
              </p>
              <p className="text-body-sm font-medium text-ink">Held funds, not promises.</p>
            </Reveal>
          </li>
        </ol>
      </div>
    </section>
  );
}

const rowClass = "border-b border-line py-8 first:pt-0 md:py-10";
const bodyClass = "max-w-[56ch] text-body text-pretty text-ink-muted";

function RowHead({
  number,
  icon: Icon,
  title,
}: {
  number: string;
  icon: LucideIcon;
  title: string;
}) {
  return (
    <div className="flex items-baseline gap-4">
      <span className="text-body-sm font-medium text-ink-muted tabular">{number}</span>
      <h3 className="flex items-center gap-2 text-h3 text-ink">
        {title}
        <Icon aria-hidden="true" className="size-5 text-brand" strokeWidth={1.5} />
      </h3>
    </div>
  );
}
