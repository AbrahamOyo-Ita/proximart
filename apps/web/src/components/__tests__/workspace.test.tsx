import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { WorkspaceOverview } from "../workspace/overview";
import { ReviewsPanel, EarningsPanel } from "../workspace/shared-panels";

/**
 * Smoke tests for the seller tools.
 *
 * They exist because these screens are client-heavy and gated: a broken import
 * or a missing provider would otherwise only show up when someone signs in on a
 * phone. Each assertion is something the owner actually reads on the dashboard.
 */

function Providers({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("workspace overview", () => {
  it("lists today's work, the score and the plan", async () => {
    render(
      <Providers>
        <WorkspaceOverview role="professional" />
      </Providers>,
    );

    expect(await screen.findByRole("heading", { name: "Today" }, { timeout: 8_000 })).toBeInTheDocument();
    expect(screen.getByText("Ngozi Eze — changeover")).toBeInTheDocument();
    expect(screen.getByText("Integrity Score")).toBeInTheDocument();
    expect(screen.getAllByText(/Quotes this month/).length).toBeGreaterThan(0);
  }, 20_000);

  it("renders reviews with a reply field for unanswered ones", async () => {
    render(
      <Providers>
        <ReviewsPanel role="professional" />
      </Providers>,
    );

    expect(await screen.findByText("Blessing Akpan", {}, { timeout: 8_000 })).toBeInTheDocument();
    expect(screen.getAllByLabelText("Your reply").length).toBeGreaterThan(0);
  }, 20_000);

  it("shows earnings, the next payout and the payout account", async () => {
    render(
      <Providers>
        <EarningsPanel role="professional" />
      </Providers>,
    );

    expect(await screen.findByRole("heading", { name: "Earnings" }, { timeout: 8_000 })).toBeInTheDocument();
    expect(screen.getByText("Next payout")).toBeInTheDocument();
    expect(screen.getByText(/Guaranty Trust Bank/)).toBeInTheDocument();
  }, 20_000);
});
