import { describe, expect, it } from "vitest";
import {
  addDaysIso,
  addMonths,
  formatLongDate,
  formatTime12,
  monthGrid,
  parseIsoDate,
  timeOptions,
  toIsoDate,
} from "@proximart/ui";

/**
 * The custom pickers carry date logic that a native input used to hide, so the
 * arithmetic gets its own tests: a six-row grid that never jumps, a Monday
 * start, real-calendar rejection of 31 February, and 12-hour labels over a
 * 24-hour value.
 */
describe("calendar maths", () => {
  it("always produces six Monday-first weeks", () => {
    const grid = monthGrid(2026, 11); // December 2026
    expect(grid).toHaveLength(42);
    expect(new Date(`${grid[0]}T00:00:00`).getDay()).toBe(1);
    expect(grid).toContain("2026-12-01");
    expect(grid).toContain("2026-12-31");
  });

  it("rejects dates that do not exist instead of rolling them forward", () => {
    expect(parseIsoDate("2026-02-31")).toBeNull();
    expect(parseIsoDate("2026-13-01")).toBeNull();
    expect(parseIsoDate("06/12/2026")).toBeNull();
    expect(parseIsoDate("2026-02-28")?.getDate()).toBe(28);
  });

  it("steps days and months across boundaries", () => {
    expect(addDaysIso("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysIso("2026-03-01", -1)).toBe("2026-02-28");
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-01");
    expect(addMonths("2026-01-15", -1)).toBe("2025-12-01");
  });

  it("formats in Nigerian order, not the browser's guess", () => {
    expect(toIsoDate(new Date(2026, 11, 6))).toBe("2026-12-06");
    expect(formatLongDate("2026-12-06")).toBe("Sun, 6 Dec 2026");
    expect(formatLongDate("")).toBe("");
  });
});

describe("time picker", () => {
  it("labels times in 12-hour prose while keeping 24-hour values", () => {
    expect(formatTime12("00:00")).toBe("12:00 am");
    expect(formatTime12("00:30")).toBe("12:30 am");
    expect(formatTime12("09:00")).toBe("9:00 am");
    expect(formatTime12("12:00")).toBe("12:00 pm");
    expect(formatTime12("14:05")).toBe("2:05 pm");
    expect(formatTime12("23:30")).toBe("11:30 pm");
    expect(formatTime12("")).toBe("");
  });

  it("offers a full day at the chosen step", () => {
    expect(timeOptions(30)).toHaveLength(48);
    expect(timeOptions(60)).toHaveLength(24);
    expect(timeOptions(15)).toHaveLength(96);
    expect(timeOptions(30)[0]).toBe("00:00");
    expect(timeOptions(30).at(-1)).toBe("23:30");
  });

  it("keeps a saved value that is off the grid selectable", () => {
    expect(timeOptions(30, "08:10")).toContain("08:10");
    expect(timeOptions(30, "08:10")).toHaveLength(49);
    expect(timeOptions(30, "08:00")).toHaveLength(48);
  });
});
