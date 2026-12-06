"use client";

import { motion } from "motion/react";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import { useState } from "react";
import type { HeroSlide } from "./hero-slides";

/**
 * The image half of a hero slide.
 *
 * When the photograph exists it is rendered with next/image, correctly sized
 * and (for the first slide only) prioritised. When it does not — the honest
 * state of this repository until the shoot lands — we show a composed beige
 * panel with the slide's icon and the exact file to add. Never a broken image,
 * never a stock photo standing in for a Nigerian home.
 */
export function HeroSlideImage({
  slide,
  priority,
  hasImage,
}: {
  slide: HeroSlide;
  priority: boolean;
  hasImage: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = hasImage && !failed;
  const Icon = slide.icon;
  const fileName = slide.image.src.split("/").slice(-1)[0] ?? slide.image.src;

  return (
    <div className="relative size-full overflow-hidden rounded-xl border border-line bg-beige">
      {showImage ? (
        <Image
          src={slide.image.src}
          alt={slide.image.alt}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 54vw, 100vw"
          onError={() => setFailed(true)}
          className="object-cover"
        />
      ) : (
        <div className="relative flex size-full flex-col items-center justify-center gap-3 p-5 text-center">
          <div aria-hidden="true" className="pm-hero-glow absolute inset-0 opacity-50" />
          <div
            aria-hidden="true"
            className="absolute -top-10 -right-8 size-40 rounded-full bg-lime-200/50"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-12 -left-10 size-44 rounded-full bg-teal-100/60"
          />
          <span className="relative flex size-20 items-center justify-center rounded-full bg-surface shadow-sm">
            <Icon aria-hidden="true" className="size-9 text-brand" strokeWidth={1.5} />
          </span>
          <p className="relative text-body-sm font-semibold text-brand">{slide.eyebrow}</p>
          <p className="relative max-w-[26ch] text-caption text-ink-muted">
            Photography for this slide is not in the repository yet.
          </p>
          <code className="relative rounded-sm bg-surface/90 px-2 py-1 text-[11px] text-ink-muted">
            public/images/hero/{fileName}
          </code>
          <span className="relative inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
            <ImageOff aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
            Placeholder shown instead
          </span>
        </div>
      )}
    </div>
  );
}

/** Slow Ken Burns drift. Pure transform, disabled under reduced motion. */
export function HeroDrift({ children, active }: { children: React.ReactNode; active: boolean }) {
  return (
    <motion.div
      className="size-full"
      initial={false}
      animate={active ? { scale: [1, 1.045] } : { scale: 1 }}
      transition={active ? { duration: 6, ease: "linear" } : { duration: 0 }}
    >
      {children}
    </motion.div>
  );
}
