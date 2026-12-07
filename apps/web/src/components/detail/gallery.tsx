"use client";

import { Dialog, DialogContent } from "@proximart/ui";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Image as SharedImage } from "@proximart/shared";
import { cn } from "@proximart/ui";

/**
 * Gallery + lightbox.
 *
 * Server-rendered as a real grid of `next/image` tiles (blurred placeholder,
 * sized for the column) and upgraded here: tap any photo for a full-screen view
 * you can swipe, arrow through, and pinch or double-tap to zoom.
 */
export function Gallery({
  images,
  title,
  variant = "grid",
  priority = false,
}: {
  images: SharedImage[];
  title: string;
  variant?: "grid" | "cover";
  priority?: boolean;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);

  const close = useCallback(() => {
    setOpenIndex(null);
    setZoom(1);
  }, []);

  const step = useCallback(
    (direction: 1 | -1) => {
      setZoom(1);
      setOpenIndex((current) => {
        if (current === null) return current;
        const next = current + direction;
        if (next < 0 || next >= images.length) return current;
        return next;
      });
    },
    [images.length],
  );

  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, openIndex, step]);

  if (images.length === 0) return null;
  const cover = images[0]!;

  if (variant === "cover") {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpenIndex(0)}
          className="group relative block aspect-[16/9] w-full overflow-hidden rounded-lg bg-surface-muted focus-visible:focus-ring"
          aria-label={`Open photos of ${title}`}
        >
          <Image
            src={cover.url}
            alt={cover.alt}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
          <span className="absolute right-3 bottom-3 rounded-full bg-ink/70 px-3 py-1 text-caption font-medium text-white">
            {images.length} photo{images.length === 1 ? "" : "s"}
          </span>
        </button>
        <Lightbox
          images={images}
          title={title}
          index={openIndex}
          zoom={zoom}
          onZoom={setZoom}
          onClose={close}
          onStep={step}
          onSelect={setOpenIndex}
        />
      </>
    );
  }

  return (
    <>
      <div
        className={cn(
          "grid gap-1.5 sm:gap-2",
          // Columns follow the count so the big first photo never leaves a hole:
          // 3 → one large + two stacked, 5 → one large + a 2×2.
          images.length === 1 && "grid-cols-1",
          images.length === 2 && "grid-cols-2",
          (images.length === 3 || images.length === 4) && "grid-cols-2 lg:grid-cols-3",
          images.length >= 5 && "grid-cols-2 lg:grid-cols-4",
        )}
      >
        {images.slice(0, 5).map((image, index) => (
          <button
            key={`${image.url}-${index}`}
            type="button"
            onClick={() => setOpenIndex(index)}
            className={cn(
              "group relative overflow-hidden rounded-md bg-surface-muted focus-visible:focus-ring",
              "aspect-[4/3]",
              index === 0 && images.length > 2 && "col-span-2 row-span-2 lg:aspect-auto",
              // With four, the last one closes the row under the large photo.
              images.length === 4 && index === 3 && "lg:col-span-3 lg:aspect-[16/5]",
            )}
            aria-label={`Photo ${index + 1} of ${images.length}: ${image.alt}`}
          >
            <Image
              src={image.url}
              alt={image.alt}
              fill
              priority={priority && index === 0}
              sizes={index === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            {index === 4 && images.length > 5 ? (
              <span className="absolute inset-0 flex items-center justify-center bg-ink/55 text-body font-semibold text-white">
                +{images.length - 5} more
              </span>
            ) : null}
          </button>
        ))}
      </div>
      <Lightbox
        images={images}
        title={title}
        index={openIndex}
        zoom={zoom}
        onZoom={setZoom}
        onClose={close}
        onStep={step}
        onSelect={setOpenIndex}
      />
    </>
  );
}

function Lightbox({
  images,
  title,
  index,
  zoom,
  onZoom,
  onClose,
  onStep,
  onSelect,
}: {
  images: SharedImage[];
  title: string;
  index: number | null;
  zoom: number;
  onZoom: (next: number) => void;
  onClose: () => void;
  onStep: (direction: 1 | -1) => void;
  onSelect: (index: number) => void;
}) {
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchStartRef = useRef<number | null>(null);
  const image = index === null ? null : images[index];
  if (index === null || !image) return null;

  const onPointerDown = (event: React.PointerEvent) => {
    const store = pointersRef.current;
    store.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (store.size === 2) {
      const [a, b] = [...store.values()];
      if (a && b) pinchStartRef.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const store = pointersRef.current;
    if (!store.has(event.pointerId)) return;
    store.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const start = pinchStartRef.current;
    if (store.size === 2 && start) {
      const [a, b] = [...store.values()];
      if (!a || !b) return;
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      onZoom(Math.min(3, Math.max(1, distance / start)));
    }
  };

  const onPointerUp = (event: React.PointerEvent) => {
    const store = pointersRef.current;
    store.delete(event.pointerId);
    if (store.size < 2) pinchStartRef.current = null;
    if (store.size === 0 && zoom <= 1.05) onZoom(1);
  };

  return (
    <Dialog open onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent
        size="lg"
        hideClose
        className="max-h-[96dvh] w-[calc(100vw-16px)] max-w-none border-none bg-ink p-0 sm:max-w-[min(96vw,72rem)]"
        aria-label={`Photos of ${title}`}
      >
        <div className="flex items-center justify-between gap-2 px-3 py-2 text-white">
          <p className="text-body-sm font-medium">
            {index + 1} / {images.length} · {image.alt}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photos"
            className="rounded-full p-2 hover:bg-white/10 focus-visible:focus-ring-inverse"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        <div
          className="relative flex-1 touch-none overflow-hidden"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={() => onZoom(zoom > 1 ? 1 : 2)}
        >
          <Image
            src={image.url}
            alt={image.alt}
            fill
            sizes="100vw"
            className="object-contain transition-transform duration-200"
            style={{ transform: `scale(${zoom})` }}
          />
          <button
            type="button"
            onClick={() => onStep(-1)}
            disabled={index === 0}
            aria-label="Previous photo"
            className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-ink/60 p-3 text-white disabled:opacity-30"
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => onStep(1)}
            disabled={index === images.length - 1}
            aria-label="Next photo"
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-ink/60 p-3 text-white disabled:opacity-30"
          >
            <ChevronRight aria-hidden="true" className="size-5" />
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto p-3">
          {images.map((thumb, thumbIndex) => (
            <button
              key={`${thumb.url}-thumb-${thumbIndex}`}
              type="button"
              onClick={() => onSelect(thumbIndex)}
              aria-label={`Show photo ${thumbIndex + 1}`}
              aria-current={thumbIndex === index}
              className={cn(
                "relative size-14 shrink-0 overflow-hidden rounded-sm border-2",
                thumbIndex === index ? "border-lime-500" : "border-transparent opacity-70",
              )}
            >
              <Image src={thumb.url} alt="" fill sizes="56px" className="object-cover" />
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
