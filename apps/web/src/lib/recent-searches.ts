/**
 * Recent search terms, stored on the device only. Every access is wrapped: a
 * user in a private window, with storage disabled, or with a full quota must
 * still get a working search — just without memory.
 */
const KEY = "proximart.recent-searches.v1";
const LIMIT = 6;

export function readRecentSearches(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is string => typeof value === "string").slice(0, LIMIT);
  } catch {
    return [];
  }
}

export function rememberSearch(term: string): string[] {
  const clean = term.trim();
  if (clean.length < 2) return readRecentSearches();
  const next = [clean, ...readRecentSearches().filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(
    0,
    LIMIT,
  );
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage is a convenience here, never a requirement.
  }
  return next;
}

export function clearRecentSearches(): string[] {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  return [];
}
