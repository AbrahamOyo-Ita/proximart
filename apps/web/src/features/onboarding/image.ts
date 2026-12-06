"use client";

import imageCompression from "browser-image-compression";

export type CompressedImage = {
  /** A WebP data URL: small enough to survive IndexedDB and a page reload. */
  src: string;
  name: string;
  bytes: number;
  width: number;
  height: number;
};

const MAX_BYTES = 150 * 1024;
const MAX_EDGE = 1600;

/**
 * Compress anything a phone hands us into a WebP under 150KB.
 *
 * The library finds a quality that fits the budget; we then read it back for
 * the real dimensions so the preview can reserve the right space.
 */
export async function compressToWebp(file: File): Promise<CompressedImage> {
  const compressed = await imageCompression(file, {
    maxSizeMB: MAX_BYTES / (1024 * 1024),
    maxWidthOrHeight: MAX_EDGE,
    fileType: "image/webp",
    useWebWorker: true,
    initialQuality: 0.82,
  });

  const { src, bytes, width, height } = await readAsDataUrl(compressed);
  return { src, bytes, width, height, name: file.name };
}

function readAsDataUrl(file: Blob): Promise<{
  src: string;
  bytes: number;
  width: number;
  height: number;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("That photo could not be read. Try another one."));
    reader.onload = () => {
      const src = String(reader.result ?? "");
      const image = new Image();
      image.onerror = () => resolve({ src, bytes: file.size, width: 0, height: 0 });
      image.onload = () =>
        resolve({ src, bytes: file.size, width: image.naturalWidth, height: image.naturalHeight });
      image.src = src;
    };
    reader.readAsDataURL(file);
  });
}

/** Bytes as people read them: "146 KB", "1.2 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
