import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { OTPInput } from "@proximart/ui";

/**
 * OTPInput is the one component a customer meets at their most impatient moment.
 * These tests cover the behaviours people actually try: typing, pasting the SMS,
 * and backspacing a mistake.
 */
function Harness({
  onComplete,
  initial = "",
  error = null,
  disabled = false,
}: {
  onComplete?: (value: string) => void;
  initial?: string;
  error?: string | null;
  disabled?: boolean;
}) {
  const [value, setValue] = useState(initial);
  return (
    <OTPInput
      label="Verification code"
      value={value}
      onChange={setValue}
      onComplete={onComplete}
      error={error}
      disabled={disabled}
    />
  );
}

describe("OTPInput", () => {
  it("renders six labelled boxes", () => {
    render(<Harness />);
    for (let index = 1; index <= 6; index += 1) {
      expect(screen.getByLabelText(`Digit ${index} of 6`)).toBeInTheDocument();
    }
  });

  it("fills the box and moves focus forward as digits are typed", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByLabelText("Digit 1 of 6"));
    await user.keyboard("48");

    expect(screen.getByLabelText("Digit 1 of 6")).toHaveValue("4");
    expect(screen.getByLabelText("Digit 2 of 6")).toHaveValue("8");
    expect(screen.getByLabelText("Digit 3 of 6")).toHaveFocus();
  });

  it("calls onComplete once the sixth digit lands", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);

    await user.click(screen.getByLabelText("Digit 1 of 6"));
    await user.keyboard("482913");

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith("482913");
  });

  it("pastes a full SMS code into the boxes", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);

    const first = screen.getByLabelText("Digit 1 of 6");
    await user.click(first);
    await user.paste("482 913");

    expect(screen.getByLabelText("Digit 1 of 6")).toHaveValue("4");
    expect(screen.getByLabelText("Digit 6 of 6")).toHaveValue("3");
    expect(onComplete).toHaveBeenCalledWith("482913");
  });

  it("ignores non-numeric pastes instead of rendering letters", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByLabelText("Digit 1 of 6"));
    await user.paste("hello");

    expect(screen.getByLabelText("Digit 1 of 6")).toHaveValue("");
  });

  it("clears the current box on backspace, then walks back", async () => {
    const user = userEvent.setup();
    render(<Harness initial="482913" />);

    const sixth = screen.getByLabelText("Digit 6 of 6");
    await user.click(sixth);
    await user.keyboard("{Backspace}");
    expect(sixth).toHaveValue("");

    await user.keyboard("{Backspace}");
    expect(screen.getByLabelText("Digit 5 of 6")).toHaveValue("");
    expect(screen.getByLabelText("Digit 5 of 6")).toHaveFocus();
  });

  it("moves with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<Harness initial="48" />);

    await user.click(screen.getByLabelText("Digit 2 of 6"));
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByLabelText("Digit 1 of 6")).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByLabelText("Digit 2 of 6")).toHaveFocus();
  });

  it("announces an error and marks the boxes invalid", () => {
    render(<Harness error="That code has expired" />);

    expect(screen.getByRole("alert")).toHaveTextContent("That code has expired");
    expect(screen.getByLabelText("Digit 1 of 6")).toHaveAttribute("aria-invalid", "true");
  });

  it("cannot be typed into while disabled", async () => {
    const user = userEvent.setup();
    render(<Harness disabled />);

    const first = screen.getByLabelText("Digit 1 of 6");
    expect(first).toBeDisabled();
    await user.type(first, "4");
    expect(first).toHaveValue("");
  });

  it("links the error to the group for screen readers", () => {
    render(<Harness error="Enter all six digits" />);
    const group = screen.getByRole("group", { name: "Verification code" });
    expect(group.getAttribute("aria-describedby")).toMatch(/error$/);
  });
});
