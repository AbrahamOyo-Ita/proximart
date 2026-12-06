"use client";

import { Button, ProgressBar, cn } from "@proximart/ui";
import { GripVertical, ImagePlus, Loader2, RotateCcw, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { compressToWebp, formatBytes, type CompressedImage } from "@/features/onboarding/image";
import { FieldLabel } from "./fields";

export type PhotoAsset = CompressedImage & { id: string };

type PendingPhoto = { id: string; name: string; status: "working" | "error"; message?: string };

let counter = 0;
const nextId = () => `photo-${Date.now().toString(36)}-${(counter += 1)}`;

/**
 * Photos, compressed before they leave the device.
 *
 * Anything a phone camera produces goes through `compressToWebp` (WebP, under
 * 150KB); while that runs the tile shows a bar, and a failure leaves a retry
 * button rather than a silent gap. Order matters — the first photo is the one
 * people see — so tiles can be dragged.
 */
export function PhotosField({
  value,
  onChange,
  label = "Photos",
  hint = "Three to six is plenty. The first one is what people see in search.",
  max = 8,
}: {
  value: PhotoAsset[];
  onChange: (next: PhotoAsset[]) => void;
  label?: string;
  hint?: string;
  max?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const valueRef = useRef(value);
  const [pending, setPending] = useState<PendingPhoto[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  // The parent owns the list; this mirror lets a batch of files append in order
  // without reading a stale `value` from the closure.
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const busy = pending.some((item) => item.status === "working");
  const full = value.length + pending.filter((item) => item.status === "working").length >= max;

  const handleFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((file) => file.type.startsWith("image/"));
    let collected = valueRef.current;
    for (const file of list) {
      if (value.length + pending.length >= max) break;
      const id = nextId();
      setPending((current) => [...current, { id, name: file.name, status: "working" }]);
      try {
        const compressed = await compressToWebp(file);
        collected = [...collected, { ...compressed, id }];
        valueRef.current = collected;
        onChange(collected);
        setPending((current) => current.filter((item) => item.id !== id));
      } catch {
        setPending((current) =>
          current.map((item) =>
            item.id === id
              ? { ...item, status: "error", message: "That photo would not compress. Try another." }
              : item,
          ),
        );
      }
    }
  };

  const retry = (item: PendingPhoto) => {
    setPending((current) => current.filter((entry) => entry.id !== item.id));
    inputRef.current?.click();
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= value.length || from === to) return;
    const next = [...value];
    const [moved] = next.splice(from, 1);
    if (moved) next.splice(to, 0, moved);
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-3">
      <FieldLabel label={label} hint={hint} />

      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          if (event.dataTransfer.files.length) void handleFiles(event.dataTransfer.files);
        }}
        className={cn(
          "rounded-lg border-2 border-dashed p-3 transition-colors",
          full ? "border-line bg-surface-muted" : "border-line-strong/60 bg-surface-muted/60",
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-caption text-ink-muted">
            <Upload aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {full ? `That is ${max} photos — the maximum.` : "Drag photos here, or choose them."}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => inputRef.current?.click()}
            disabled={full}
            leftIcon={<ImagePlus aria-hidden="true" className="size-4" />}
          >
            Add photos
          </Button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(event) => {
            if (event.target.files) void handleFiles(event.target.files);
            event.target.value = "";
          }}
        />

        {value.length === 0 && pending.length === 0 ? (
          <p className="mt-3 text-caption text-ink-muted">
            No photos yet. Photos are compressed on your phone to WebP under 150KB, so this works on
            a slow connection.
          </p>
        ) : null}

        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {value.map((photo, index) => (
            <li
              key={photo.id}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragEnd={() => {
                setDragIndex(null);
                setOverIndex(null);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setOverIndex(index);
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (dragIndex !== null) move(dragIndex, index);
                setDragIndex(null);
                setOverIndex(null);
              }}
              className={cn(
                "group relative overflow-hidden rounded-md border bg-surface",
                overIndex === index && dragIndex !== null ? "border-brand" : "border-line",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.src}
                alt={`${photo.name} — ${index === 0 ? "cover photo" : `photo ${index + 1}`}`}
                className="aspect-square w-full object-cover"
              />
              {index === 0 ? (
                <span className="absolute top-1 left-1 rounded-full bg-ink/75 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  Cover
                </span>
              ) : null}
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-ink/70 px-1 py-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                <button
                  type="button"
                  onClick={() => move(index, index - 1)}
                  disabled={index === 0}
                  aria-label="Move photo earlier"
                  className="flex size-7 items-center justify-center rounded-sm text-white disabled:opacity-40"
                >
                  <GripVertical aria-hidden="true" className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(value.filter((entry) => entry.id !== photo.id))}
                  aria-label={`Remove ${photo.name}`}
                  className="flex size-7 items-center justify-center rounded-sm text-white hover:text-danger"
                >
                  <Trash2 aria-hidden="true" className="size-3.5" />
                </button>
              </div>
              <p className="sr-only">{formatBytes(photo.bytes)}</p>
            </li>
          ))}

          {pending.map((item) => (
            <li
              key={item.id}
              className="flex aspect-square flex-col items-center justify-center gap-2 rounded-md border border-line bg-surface p-2 text-center"
            >
              {item.status === "working" ? (
                <>
                  <Loader2 aria-hidden="true" className="size-5 animate-spin text-brand" />
                  <ProgressBar value={0} indeterminate size="sm" hideValue className="w-full" />
                  <span className="text-[10px] text-ink-muted">Compressing…</span>
                </>
              ) : (
                <>
                  <p className="text-[10px] text-danger-ink">{item.message}</p>
                  <button
                    type="button"
                    onClick={() => retry(item)}
                    className="inline-flex items-center gap-1 rounded-sm text-[10px] font-medium text-brand underline"
                  >
                    <RotateCcw aria-hidden="true" className="size-3" />
                    Try again
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>

      <p className="text-caption text-ink-muted">
        {value.length} of {max} added
        {value.length > 0
          ? ` · ${formatBytes(value.reduce((total, photo) => total + photo.bytes, 0))} total`
          : ""}
        {busy ? " · still compressing" : ""}
      </p>
    </div>
  );
}

/** One photo, cropped by the frame it sits in: a logo circle or a cover band. */
export function SinglePhotoField({
  value,
  onChange,
  label,
  hint,
  shape = "wide",
}: {
  value: PhotoAsset | null;
  onChange: (next: PhotoAsset | null) => void;
  label: string;
  hint?: string;
  shape?: "wide" | "circle";
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<"idle" | "working" | "error">("idle");

  const pick = async (file: File) => {
    setStatus("working");
    try {
      const compressed = await compressToWebp(file);
      onChange({ ...compressed, id: nextId() });
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <FieldLabel label={label} hint={hint} />
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "relative overflow-hidden border border-line bg-surface-muted",
            shape === "circle" ? "size-16 rounded-full" : "h-20 w-32 rounded-md",
          )}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value.src} alt={label} className="size-full object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center text-ink-muted">
              <ImagePlus aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </span>
          )}
        </div>
        <div className="flex flex-col items-start gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => inputRef.current?.click()}
            isLoading={status === "working"}
            loadingText="Compressing…"
          >
            {value ? "Replace" : "Choose photo"}
          </Button>
          {value ? (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="rounded-sm text-caption text-ink-muted underline underline-offset-2 hover:text-ink"
            >
              Remove
            </button>
          ) : null}
          {status === "error" ? (
            <p role="alert" className="text-caption text-danger-ink">
              That file would not open. Try a JPG or PNG.
            </p>
          ) : null}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void pick(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}
