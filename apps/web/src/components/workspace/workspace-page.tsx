"use client";

import { Button } from "@proximart/ui";
import { useRouter } from "next/navigation";
import type { WorkspaceRole } from "@proximart/shared";
import { useSessionStore } from "@/stores/session-store";
import { WorkspaceShell } from "./shell";
import { WorkspaceOverview } from "./overview";
import { AnalyticsPanel, AvailabilityPanel, JobsPanel, LeadsPanel, PortfolioPanel, ServicesPanel } from "./pro-panels";
import { DealsPanel, InventoryPanel, OrdersPanel, ProductsPanel, StoreProfilePanel } from "./store-panels";
import { ActiveRentalsPanel, RentalCalendarPanel, RentalItemsPanel, RentalRequestsPanel } from "./rental-panels";
import { EnquiriesPanel, ReservationsPanel, SpaceCalendarPanel, SpacesPanel } from "./space-panels";
import { BusinessDealsPanel, BusinessReviewsPanel, MenuPanel, PlacePanel } from "./business-panels";
import { EarningsPanel, ReviewsPanel, ToolsPanel } from "./shared-panels";
import { RoleSwitcher } from "./role-switcher";

type SellerRole = Exclude<WorkspaceRole, "customer">;

function Panel({ role, tab }: { role: SellerRole; tab: string }) {
  if (tab === "overview") return <WorkspaceOverview role={role} />;

  if (role === "professional") {
    switch (tab) {
      case "leads":
        return <LeadsPanel />;
      case "bookings":
        return <JobsPanel />;
      case "services":
        return <ServicesPanel />;
      case "portfolio":
        return <PortfolioPanel />;
      case "availability":
        return <AvailabilityPanel />;
      case "analytics":
        return <AnalyticsPanel />;
    }
  }

  if (role === "vendor") {
    switch (tab) {
      case "products":
        return <ProductsPanel />;
      case "inventory":
        return <InventoryPanel />;
      case "orders":
        return <OrdersPanel />;
      case "deals":
        return <DealsPanel />;
      case "profile":
        return <StoreProfilePanel />;
    }
  }

  if (role === "rental_owner") {
    switch (tab) {
      case "items":
        return <RentalItemsPanel />;
      case "calendar":
        return <RentalCalendarPanel />;
      case "requests":
        return <RentalRequestsPanel />;
      case "rentals":
        return <ActiveRentalsPanel />;
    }
  }

  if (role === "space_owner") {
    switch (tab) {
      case "spaces":
        return <SpacesPanel />;
      case "calendar":
        return <SpaceCalendarPanel />;
      case "reservations":
        return <ReservationsPanel />;
      case "enquiries":
        return <EnquiriesPanel />;
    }
  }

  if (role === "business_owner") {
    switch (tab) {
      case "place":
        return <PlacePanel />;
      case "menu":
        return <MenuPanel />;
      case "deals":
        return <BusinessDealsPanel />;
    }
  }

  if (tab === "reviews") return role === "business_owner" ? <BusinessReviewsPanel /> : <ReviewsPanel role={role} />;
  if (tab === "earnings") return <EarningsPanel role={role} />;
  if (tab === "tools") return <ToolsPanel role={role} />;

  return <WorkspaceOverview role={role} />;
}

/**
 * One entry point per workspace route. Keeping the tab switch here means a new
 * tab is one line rather than another page that quietly drifts from its siblings.
 */
export function WorkspacePage({ role, tab = "overview" }: { role: SellerRole; tab?: string }) {
  const workspaces = useSessionStore((state) => state.workspaces);
  const router = useRouter();
  const hasRole = workspaces.includes(role);

  if (!hasRole) {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col gap-3 px-4 py-16 text-center">
        <h1 className="text-h2 font-semibold text-ink">This workspace is not on your account</h1>
        <p className="text-body-sm text-ink-muted">
          You can switch to a workspace you do have, or add this one from your account settings.
        </p>
        <div className="mx-auto w-72">
          <RoleSwitcher />
        </div>
        <Button variant="outline" onClick={() => router.push("/account")}>
          Account settings
        </Button>
      </div>
    );
  }

  return (
    <WorkspaceShell role={role} tab={tab}>
      <Panel role={role} tab={tab} />
    </WorkspaceShell>
  );
}

export type { SellerRole };
