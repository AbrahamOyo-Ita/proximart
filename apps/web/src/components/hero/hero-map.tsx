"use client";

import { EASE_OUT, cn, useReducedMotion } from "@proximart/ui";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, MapPin, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRequireAuth } from "@/hooks/use-require-auth";
import type { MapNode, SceneNodes } from "./use-scene-nodes";

/**
 * Where the pins sit, as a percentage of the stage. Hand-placed so that every
 * pin has air around it and the default card (above the first pin) never sits
 * on another one. Phones show the first six.
 */
const SLOTS: { x: number; y: number }[] = [
  { x: 50, y: 80 },
  { x: 9, y: 34 },
  { x: 91, y: 44 },
  { x: 12, y: 74 },
  { x: 89, y: 84 },
  { x: 30, y: 93 },
  { x: 27, y: 46 },
  { x: 73, y: 40 },
  { x: 72, y: 70 },
  { x: 36, y: 24 },
];

const CARD_WIDTH = 272;
const GAP = 18;

type Layout = { left: number; top: number; tail: "down" | "up" | null; tailX: number };

/**
 * The map half of the hero: a faded illustrated street map of the chosen city,
 * ten pins from live listings, and one card for the selected pin.
 *
 * The stage starts below the search bar, so the card can never cover the
 * headline. It is placed above its pin when it fits, below when it does not,
 * and clamped inside the stage otherwise — never outside it, at any width.
 */
export function HeroMap({
  city,
  data,
  noun,
  onInteract,
}: {
  city: "calabar" | "uyo";
  data: SceneNodes;
  noun: string;
  onInteract: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [cardHeight, setCardHeight] = useState(300);
  const nodes = data.nodes.slice(0, SLOTS.length);

  // A new scene or city starts on its first pin, card open. The pick is keyed
  // by that first pin, so it resets itself without an effect.
  const firstId = nodes[0]?.id ?? null;
  const [pick, setPick] = useState<{ key: string | null; id: string | null; dismissed: boolean }>({
    key: null,
    id: null,
    dismissed: false,
  });
  const current = pick.key === firstId ? pick : { key: firstId, id: firstId, dismissed: false };
  const selectedId = current.id;
  const dismissed = current.dismissed;
  const setDismissed = (value: boolean) => setPick({ ...current, dismissed: value });
  const setSelectedId = (id: string) => setPick({ key: firstId, id, dismissed: false });
  const selectedIndex = dismissed
    ? -1
    : Math.max(0, nodes.findIndex((node) => node.id === selectedId));
  const selected = selectedIndex >= 0 ? nodes[selectedIndex] : undefined;
  const cityName = city === "uyo" ? "Uyo" : "Calabar";

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setCardHeight(entry.contentRect.height);
    });
    observer.observe(card);
    return () => observer.disconnect();
  }, [selected?.id]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setPick((prev) => ({
        ...(prev.key === firstId ? prev : { key: firstId, id: firstId }),
        dismissed: true,
      }));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, firstId]);

  const layout = selected ? placeCard(SLOTS[selectedIndex]!, size, cardHeight) : null;

  const choose = (node: MapNode) => {
    onInteract();
    if (node.id === selected?.id) {
      setDismissed(true);
      return;
    }
    setSelectedId(node.id);
  };

  return (
    <div
      ref={stageRef}
      className="relative h-[480px] sm:h-[500px] lg:h-[540px]"
      onPointerDown={onInteract}
    >
      {/* Pins */}
      <ul aria-label={`Top ${noun} in ${cityName}`} className="absolute inset-0">
        {data.status === "pending"
          ? SLOTS.map((slot, index) => (
              <li
                key={index}
                aria-hidden="true"
                className={cn("absolute -translate-x-1/2 -translate-y-1/2", index > 5 && "hidden sm:block")}
                style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
              >
                <span className="block size-11 animate-pulse rounded-full bg-surface shadow-md ring-4 ring-surface" />
              </li>
            ))
          : nodes.map((node, index) => {
              const slot = SLOTS[index]!;
              const active = node.id === selected?.id;
              return (
                <li
                  key={node.id}
                  className={cn(
                    "absolute -translate-x-1/2 -translate-y-1/2",
                    index > 5 && "hidden sm:block",
                    active ? "z-30" : "z-10",
                  )}
                  style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                >
                  <motion.button
                    type="button"
                    onClick={() => choose(node)}
                    aria-pressed={active}
                    aria-controls={active ? "hero-map-card" : undefined}
                    aria-label={`${node.title}, ${node.place}`}
                    initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
                    animate={{ scale: active ? 1.12 : 1, opacity: 1 }}
                    transition={{
                      duration: reduceMotion ? 0 : 0.35,
                      ease: EASE_OUT,
                      delay: reduceMotion ? 0 : index * 0.035,
                    }}
                    className={cn(
                      "group relative flex size-12 items-center justify-center rounded-full bg-surface shadow-md transition-shadow focus-visible:focus-ring focus-visible:outline-none",
                      active ? "ring-[3px] ring-ink" : "ring-[3px] ring-surface hover:ring-line-strong",
                    )}
                  >
                    <NodeFace node={node} />
                    {active ? null : (
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 bg-surface"
                      />
                    )}
                  </motion.button>
                </li>
              );
            })}
      </ul>

      {/* Card */}
      <AnimatePresence>
        {selected && layout ? (
          <motion.div
            key={selected.id}
            ref={cardRef}
            id="hero-map-card"
            role="group"
            aria-label={selected.title}
            initial={reduceMotion ? false : { opacity: 0, y: layout.tail === "up" ? -8 : 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, scale: 0.98, transition: { duration: 0.12 } }}
            transition={{ duration: reduceMotion ? 0 : 0.3, ease: EASE_OUT }}
            className="absolute z-20"
            style={{ left: layout.left, top: layout.top, width: CARD_WIDTH }}
          >
            <NodeCard node={selected} onClose={() => setDismissed(true)} />
            {layout.tail ? (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute size-3.5 rotate-45 bg-surface",
                  layout.tail === "down"
                    ? "-bottom-1.5 shadow-[3px_3px_4px_-2px_var(--color-line)]"
                    : "-top-1.5 shadow-[-3px_-3px_4px_-2px_var(--color-line)]",
                )}
                style={{ left: layout.tailX - 7 }}
              />
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Status chip */}
      <div className="absolute bottom-4 left-4 z-10 hidden items-center gap-2 rounded-full bg-surface/90 px-3 py-1.5 text-caption text-ink shadow-sm backdrop-blur sm:flex">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-lime" />
        {data.status === "success"
          ? `${data.total} ${noun} in ${cityName}`
          : data.status === "pending"
            ? `Finding ${noun} in ${cityName}…`
            : `Could not load ${noun}`}
      </div>

      {data.status === "error" ? (
        <div className="absolute inset-x-0 top-1/2 z-20 mx-auto flex w-fit -translate-y-1/2 flex-col items-center gap-2 rounded-2xl bg-surface px-5 py-4 text-center shadow-md">
          <p className="text-body-sm font-medium text-ink">We could not load the map pins.</p>
          <button
            type="button"
            onClick={data.retry}
            className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line-strong/50 px-4 text-body-sm font-medium text-ink hover:border-ink focus-visible:focus-ring focus-visible:outline-none"
          >
            <RotateCcw aria-hidden="true" className="size-4" strokeWidth={1.75} />
            Try again
          </button>
        </div>
      ) : null}

      {data.status === "success" && nodes.length === 0 ? (
        <p className="absolute inset-x-0 top-1/2 z-20 mx-auto w-fit -translate-y-1/2 rounded-full bg-surface px-4 py-2 text-body-sm text-ink-muted shadow-sm">
          No {noun} in {cityName} yet — try the other city.
        </p>
      ) : null}

      <p className="absolute right-4 bottom-4 z-10 hidden text-caption text-ink-muted sm:block">
        Map illustration, not to scale
      </p>
    </div>
  );
}

function placeCard(
  slot: { x: number; y: number },
  size: { width: number; height: number },
  cardHeight: number,
): Layout {
  const x = (slot.x / 100) * size.width;
  const y = (slot.y / 100) * size.height;
  const pin = 30;
  let tail: Layout["tail"] = null;
  let top: number;
  if (y - pin - GAP - cardHeight >= 8) {
    top = y - pin - GAP - cardHeight;
    tail = "down";
  } else if (y + pin + GAP + cardHeight <= size.height - 8) {
    top = y + pin + GAP;
    tail = "up";
  } else {
    top = Math.max(8, Math.min(size.height - cardHeight - 8, y - cardHeight / 2));
  }
  const left = Math.max(8, Math.min(size.width - CARD_WIDTH - 8, x - CARD_WIDTH / 2));
  const tailX = Math.max(20, Math.min(CARD_WIDTH - 20, x - left));
  return { left, top, tail, tailX };
}

function NodeFace({ node }: { node: MapNode }) {
  if (node.image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- local SVG, see AGENTS.md § Images
      <img
        src={node.image}
        alt=""
        className="size-full rounded-full object-cover"
        draggable={false}
      />
    );
  }
  return (
    <span className="flex size-full items-center justify-center rounded-full bg-ink text-caption font-semibold text-surface">
      {node.monogram}
    </span>
  );
}

function NodeCard({ node, onClose }: { node: MapNode; onClose: () => void }) {
  const router = useRouter();
  const requireAuth = useRequireAuth();

  const cta = (
    <>
      {node.cta}
      <ArrowUpRight aria-hidden="true" className="size-3.5" strokeWidth={2} />
    </>
  );
  const ctaClass =
    "inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-line-strong/40 px-3 text-caption font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-surface focus-visible:focus-ring focus-visible:outline-none";

  return (
    <div className="overflow-hidden rounded-2xl bg-surface p-2 shadow-lg ring-1 ring-line">
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-surface-muted">
        {node.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- local SVG, see AGENTS.md § Images
          <img src={node.image} alt="" className="size-full object-cover" draggable={false} />
        ) : (
          <div className="flex size-full items-center justify-center bg-ink text-h2 font-semibold text-surface">
            {node.monogram}
          </div>
        )}
        {node.badge ? (
          <span className="absolute top-2 left-2 rounded-full bg-surface px-2.5 py-1 text-caption font-medium text-ink shadow-sm">
            {node.badge}
          </span>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close card"
          className="absolute top-0 right-0 flex size-11 items-center justify-center rounded-full focus-visible:focus-ring focus-visible:outline-none"
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-surface/90 text-ink shadow-sm backdrop-blur">
            <X aria-hidden="true" className="size-3.5" strokeWidth={2} />
          </span>
        </button>
      </div>

      <div className="flex flex-col gap-2 px-1.5 pt-3 pb-1">
        <div className="flex flex-col gap-0.5">
          <p className="truncate text-body-sm font-semibold text-ink">{node.title}</p>
          <p className="inline-flex items-center gap-1 truncate text-caption text-ink-muted">
            <MapPin aria-hidden="true" className="size-3 shrink-0" strokeWidth={1.75} />
            {node.place}
          </p>
        </div>

        <ul className="flex items-center gap-2 text-caption text-ink-muted">
          {node.facts.map((fact, index) => (
            <li key={fact} className="flex items-center gap-2 truncate">
              {index > 0 ? <span aria-hidden="true" className="h-3 w-px bg-line" /> : null}
              {fact}
            </li>
          ))}
        </ul>

        <div className="mt-1 flex items-center justify-between gap-2 border-t border-line pt-2.5">
          <p className="min-w-0 truncate">
            <span className="text-body-sm font-semibold text-ink tabular">{node.price}</span>
            {node.priceNote ? (
              <span className="ml-1 text-caption text-brand">{node.priceNote}</span>
            ) : null}
          </p>
          {node.requiresAccount ? (
            <button
              type="button"
              onClick={() =>
                requireAuth({ type: "pay_bill", target: node.title, next: node.href }, () =>
                  router.push(node.href),
                )
              }
              className={ctaClass}
            >
              {cta}
            </button>
          ) : (
            <Link href={node.href} className={ctaClass}>
              {cta}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
