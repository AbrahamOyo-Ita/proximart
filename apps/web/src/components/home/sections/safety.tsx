"use client";

import {
  EASE_OUT,
  IntegrityScore,
  SegmentedControl,
  VerificationList,
  useReducedMotion,
} from "@proximart/ui";
import { motion } from "motion/react";
import { LifeBuoy, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { illustrate } from "@proximart/ui";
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

/* Illustrations are components, so they are resolved once at module scope —
   never created inside render, which would remount (and re-animate) them. */
const VerifiedArt = illustrate("verified-providers");
const ResolutionArt = illustrate("resolution");

/**
 * Three promises, each with the mechanism behind it. The Integrity Score is a
 * live demo rather than a screenshot: move the band and the ring moves, so the
 * page explains the product by behaving like it.
 */
export function SafetySection() {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState<StepValue>("74");
  const current = SCORE_STEPS.find((entry) => entry.value === step) ?? SCORE_STEPS[2];
  return (
    <section id="safety" aria-labelledby="safety-heading" className="pm-container py-6 md:py-9">
      <Reveal>
        <div className="flex flex-col gap-1">
          <h2 id="safety-heading" className="text-h2 font-semibold text-balance text-ink">
            How Proximart keeps you safe
          </h2>
          <p className="max-w-[62ch] text-body-sm text-pretty text-ink-muted">
            Three things have to be true before money moves: the person is real, the record travels
            with them, and someone answers when a job goes wrong.
          </p>
        </div>
      </Reveal>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <Reveal index={0}>
          <div className="flex h-full flex-col gap-3 rounded-lg border border-line bg-surface p-4">
            <VerifiedArt className="h-auto w-28" />
            <h3 className="flex items-center gap-2 text-body font-semibold text-ink">
              <ShieldCheck aria-hidden="true" className="size-4 text-brand" strokeWidth={1.75} />
              Verified providers
            </h3>
            <p className="text-body-sm text-pretty text-ink-muted">
              A government ID, a home or workshop address, and two references — checked before a
              badge appears. Every badge lists exactly what was checked.
            </p>
            <VerificationList levels={VERIFICATION_LEVELS} max={3} className="mt-auto" />
          </div>
        </Reveal>

        <Reveal index={1}>
          <div className="flex h-full flex-col gap-3 rounded-lg border border-line bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col">
                <span className="text-caption text-ink-muted">Integrity Score</span>
                <span className="text-body font-semibold text-ink">{current.label}</span>
              </div>
              <motion.div
                key={current.value}
                initial={reduceMotion ? false : { scale: 0.94, opacity: 0.6 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.24, ease: EASE_OUT }}
              >
                <IntegrityScore score={current.score} size="lg" compact />
              </motion.div>
            </div>
            <p className="text-body-sm text-pretty text-ink-muted">
              Built from completed jobs, review consistency, response time and how disputes end. It
              falls when a provider lets people down — that is the point.
            </p>
            <div className="mt-auto flex flex-col gap-2">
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
          </div>
        </Reveal>

        <Reveal index={2}>
          <div className="flex h-full flex-col gap-3 rounded-lg border border-line bg-surface p-4">
            <ResolutionArt className="h-auto w-28" />
            <h3 className="flex items-center gap-2 text-body font-semibold text-ink">
              <LifeBuoy aria-hidden="true" className="size-4 text-brand" strokeWidth={1.75} />
              Resolution Centre
            </h3>
            <p className="text-body-sm text-pretty text-ink-muted">
              Money paid through Proximart is held until the job is confirmed. If something goes
              wrong, a person reads the evidence and decides within two working days.
            </p>
            <p className="mt-auto text-caption text-ink-muted">Held funds, not promises.</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
