/**
 * Dates an owner has blocked.
 *
 * The public rental page and the owner's calendar must agree, so both read this
 * one store. It is small on purpose: a block is a key, a range and a label. When
 * Supabase lands this becomes a `listing_blocks` table and the two readers stay.
 */

const KEY = "proximart.listing-blocks.v1";

export type ListingBlock = {
  id: string;
  /** `rental:sony-a7-iii-24-70mm-2` or `space:marina-view-studio-3`. */
  key: string;
  from: string;
  to: string;
  label: string;
};

function read(): ListingBlock[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ListingBlock =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as ListingBlock).key === "string" &&
        typeof (item as ListingBlock).from === "string" &&
        typeof (item as ListingBlock).to === "string",
    );
  } catch {
    return [];
  }
}

function write(blocks: ListingBlock[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(blocks));
  } catch {
    // A full quota must not break the calendar; the block simply does not persist.
  }
}

export function listBlocks(key: string): ListingBlock[] {
  return read().filter((block) => block.key === key);
}

/** Every date in the block, as YYYY-MM-DD, inclusive of both ends. */
function expand(block: ListingBlock): string[] {
  const start = new Date(`${block.from}T00:00:00.000Z`).getTime();
  const end = new Date(`${block.to}T00:00:00.000Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return [block.from];
  const dates: string[] = [];
  for (let time = start; time <= end && dates.length < 400; time += 86_400_000) {
    dates.push(new Date(time).toISOString().slice(0, 10));
  }
  return dates;
}

export function listBlockedDates(key: string): string[] {
  return [...new Set(listBlocks(key).flatMap(expand))];
}

export function addBlock(input: { key: string; from: string; to: string; label: string }): ListingBlock {
  const block: ListingBlock = {
    id: `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    ...input,
  };
  write([...read(), block]);
  return block;
}

export function removeBlock(id: string): void {
  write(read().filter((block) => block.id !== id));
}
