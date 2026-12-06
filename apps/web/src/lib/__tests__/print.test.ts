import { afterEach, describe, expect, it, vi } from "vitest";
import { printElementById, printNode } from "../print";

/**
 * Printing used to call `window.print()` on the whole page, so a QR poster came
 * out with the rail, the tab bar and whatever toast was on screen. Only the
 * marked subtree may survive, and the marker must never leak.
 */
describe("printNode", () => {
  afterEach(() => {
    document.body.className = "";
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("marks one subtree, prints, and cleans up", () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => undefined);
    document.body.innerHTML = '<div id="poster">Poster</div><div id="chrome">Rail</div>';
    const node = document.getElementById("poster");

    expect(printNode(node)).toBe(true);
    expect(node?.classList.contains("pm-print-area")).toBe(true);
    expect(document.body.classList.contains("pm-printing")).toBe(true);
    expect(print).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new Event("afterprint"));
    expect(node?.classList.contains("pm-print-area")).toBe(false);
    expect(document.body.classList.contains("pm-printing")).toBe(false);
  });

  it("finds an element by id and refuses a missing one", () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => undefined);
    document.body.innerHTML = '<div id="pm-invoice">Invoice</div>';

    expect(printElementById("pm-invoice")).toBe(true);
    expect(printElementById("nope")).toBe(false);
    expect(print).toHaveBeenCalledTimes(1);
  });
});
