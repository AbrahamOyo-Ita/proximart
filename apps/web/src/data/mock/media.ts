/**
 * Imagery for seeded records.
 *
 * These are Proximart's own illustrated cover plates, not stock photos: the
 * production build is meant to carry licensed photography of Nigerian people
 * and places (see docs/design-system.md § Imagery). Keeping every URL in this
 * one file means swapping in real photography is a one-file change — drop the
 * files in /public/images and point these constants at them.
 */
const cover = (index: number) => `/images/covers/plate-${String(index).padStart(2, "0")}.svg`;

export const COVERS = {
  services: [cover(1), cover(2), cover(3), cover(4)],
  products: [cover(5), cover(6), cover(7), cover(8)],
  rentals: [cover(9), cover(10)],
  spaces: [cover(11), cover(12)],
  places: [cover(13), cover(14)],
  stores: [cover(15), cover(16)],
} as const;

export function imageAlt(label: string, context: string): string {
  return `${label} — ${context}`;
}
