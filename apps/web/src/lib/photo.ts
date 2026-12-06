"use client";

/**
 * Photos, compressed at the edge of the form.
 *
 * A mid-range Android photo is 4–6 MB; six of those over a Calabar connection is
 * a failed upload. Everything that accepts photos goes through here so the rule
 * lives in one place: max 1,400px, ~600 KB, data URL out.
 */
export async function compressPhotos(files: File[], max = 1_400): Promise<string[]> {
  const { default: imageCompression } = await import("browser-image-compression");
  return Promise.all(
    files.map(async (file) => {
      const compressed = await imageCompression(file, {
        maxWidthOrHeight: max,
        maxSizeMB: 0.6,
        useWebWorker: true,
      });
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not read that file"));
        reader.readAsDataURL(compressed);
      });
    }),
  );
}
