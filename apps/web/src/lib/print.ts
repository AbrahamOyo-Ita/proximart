/**
 * Print one element, not the app around it.
 *
 * `window.print()` on a workspace screen would otherwise put the rail, the tab
 * bar and every toast on the paper. The browser's own print pipeline still does
 * the work — no PDF library, no popup — we just mark the subtree worth keeping
 * and let `@media print` hide the rest.
 */
const PRINT_CLASS = "pm-print-area";
const BODY_CLASS = "pm-printing";

export function printNode(node: HTMLElement | null): boolean {
  if (!node || typeof window === "undefined") return false;

  const cleanup = () => {
    node.classList.remove(PRINT_CLASS);
    document.body.classList.remove(BODY_CLASS);
    window.removeEventListener("afterprint", cleanup);
  };

  node.classList.add(PRINT_CLASS);
  document.body.classList.add(BODY_CLASS);
  window.addEventListener("afterprint", cleanup);

  try {
    window.print();
  } finally {
    // Safari does not always fire afterprint; the classes must not leak into
    // the next print or into normal viewing.
    window.setTimeout(cleanup, 1_500);
  }
  return true;
}

/** Convenience for the common `id` case. */
export function printElementById(id: string): boolean {
  return printNode(document.getElementById(id));
}
