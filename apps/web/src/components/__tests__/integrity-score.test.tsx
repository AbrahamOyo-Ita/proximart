import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { formatIntegrityScore } from "@proximart/shared";
import { IntegrityScore } from "@proximart/ui";

/** The database leaves a new provider's score empty. It must never read as zero. */
describe("IntegrityScore", () => {
  it("shows a scored provider with the number and band", () => {
    render(<IntegrityScore score={82} />);
    expect(screen.getByRole("button", { name: /Integrity Score 82 out of 100/ })).toBeInTheDocument();
  });

  it("shows a new provider as New, not as zero", async () => {
    render(<IntegrityScore score={null} />);
    const trigger = screen.getByRole("button", { name: /New provider, no Integrity Score yet/ });
    expect(trigger).toHaveTextContent("New");
    expect(trigger).not.toHaveTextContent("0");
    await userEvent.click(trigger);
    expect(await screen.findByText(/Not enough completed work on Proximart to score yet/)).toBeInTheDocument();
  });

  it("formats scores for text", () => {
    expect(formatIntegrityScore(74)).toBe("74/100");
    expect(formatIntegrityScore(null)).toBe("New provider");
    expect(formatIntegrityScore(0)).toBe("0/100");
  });
});
