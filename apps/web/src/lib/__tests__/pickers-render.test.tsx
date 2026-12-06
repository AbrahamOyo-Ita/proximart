import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DatePicker, TimePicker } from "@proximart/ui";

/**
 * The pickers replaced native inputs, so they must behave like inputs: a label
 * that names the control, a button target, a popover that opens, and a value
 * that changes exactly once per choice.
 */
describe("DatePicker", () => {
  it("opens its own calendar and reports the chosen day", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker label="Which day?" value="2026-12-12" onChange={onChange} />);

    const trigger = screen.getByRole("button", { name: "Which day?" });
    expect(trigger).toHaveTextContent("Sat, 12 Dec 2026");
    await user.click(trigger);

    const grid = await screen.findByRole("grid");
    expect(within(grid).getByRole("gridcell", { name: "Sun, 6 Dec 2026" })).toBeInTheDocument();

    await user.click(within(grid).getByRole("gridcell", { name: "Wed, 16 Dec 2026" }));
    expect(onChange).toHaveBeenCalledWith("2026-12-16");
  });

  it("refuses days outside min and max", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DatePicker
        label="Start date"
        value="2026-12-12"
        min="2026-12-10"
        max="2026-12-20"
        onChange={onChange}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Start date" }));
    const grid = await screen.findByRole("grid");

    expect(within(grid).getByRole("gridcell", { name: "Tue, 8 Dec 2026" })).toBeDisabled();
    expect(within(grid).getByRole("gridcell", { name: "Mon, 21 Dec 2026" })).toBeDisabled();

    await user.click(within(grid).getByRole("gridcell", { name: "Tue, 8 Dec 2026" }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows the error message and marks the field invalid", () => {
    render(
      <DatePicker label="Quote expires" value="" onChange={() => undefined} error="Pick a date" />,
    );
    expect(screen.getByRole("button", { name: "Quote expires" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Pick a date");
  });
});

describe("TimePicker", () => {
  it("opens a 12-hour grid and reports the 24-hour value", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TimePicker label="Check-in" value="14:00" onChange={onChange} />);

    const trigger = screen.getByRole("button", { name: "Check-in" });
    expect(trigger).toHaveTextContent("2:00 pm");

    await user.click(trigger);
    const listbox = await screen.findByRole("listbox", { name: "Time" });
    await user.click(within(listbox).getByRole("option", { name: "9:30 am" }));

    expect(onChange).toHaveBeenCalledWith("09:30");
  });

  it("names the field for assistive tech even when the label is hidden", () => {
    render(
      <TimePicker
        hideLabel
        aria-label="Monday opens"
        value="08:00"
        onChange={() => undefined}
        size="sm"
      />,
    );
    expect(screen.getByRole("button", { name: "Monday opens" })).toHaveTextContent("8:00 am");
  });
});
