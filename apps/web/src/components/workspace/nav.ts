import type { WorkspaceRole } from "@proximart/shared";

export type WorkspaceTab = { key: string; label: string };

/**
 * Workspace tabs are query params on one route, not fifty pages.
 *
 * A vendor checking orders between customers should not have to remember a URL
 * tree, and every tab stays shareable and back-button safe because the state is
 * in the address bar. Detail screens (a quote, an order, a product) are real
 * routes because they are things you send to someone.
 */
export const WORKSPACE_TABS: Record<Exclude<WorkspaceRole, "customer">, WorkspaceTab[]> = {
  professional: [
    { key: "overview", label: "Overview" },
    { key: "leads", label: "Leads" },
    { key: "bookings", label: "Jobs" },
    { key: "services", label: "Services" },
    { key: "portfolio", label: "Portfolio" },
    { key: "availability", label: "Availability" },
    { key: "analytics", label: "Analytics" },
    { key: "reviews", label: "Reviews" },
    { key: "earnings", label: "Earnings" },
    { key: "tools", label: "Tools" },
  ],
  vendor: [
    { key: "overview", label: "Overview" },
    { key: "products", label: "Products" },
    { key: "inventory", label: "Inventory" },
    { key: "orders", label: "Orders" },
    { key: "deals", label: "Deals" },
    { key: "profile", label: "Store" },
    { key: "reviews", label: "Reviews" },
    { key: "earnings", label: "Earnings" },
    { key: "tools", label: "Tools" },
  ],
  rental_owner: [
    { key: "overview", label: "Overview" },
    { key: "items", label: "Items" },
    { key: "calendar", label: "Calendar" },
    { key: "requests", label: "Requests" },
    { key: "rentals", label: "Out now" },
    { key: "reviews", label: "Reviews" },
    { key: "earnings", label: "Earnings" },
    { key: "tools", label: "Tools" },
  ],
  space_owner: [
    { key: "overview", label: "Overview" },
    { key: "spaces", label: "Spaces" },
    { key: "calendar", label: "Calendar" },
    { key: "reservations", label: "Bookings" },
    { key: "enquiries", label: "Enquiries" },
    { key: "reviews", label: "Reviews" },
    { key: "earnings", label: "Earnings" },
    { key: "tools", label: "Tools" },
  ],
  business_owner: [
    { key: "overview", label: "Overview" },
    { key: "place", label: "Place" },
    { key: "menu", label: "Menu" },
    { key: "reviews", label: "Reviews" },
    { key: "deals", label: "Deals" },
    { key: "earnings", label: "Earnings" },
    { key: "tools", label: "Tools" },
  ],
};

export function tabHref(role: Exclude<WorkspaceRole, "customer">, key: string): string {
  const home = {
    professional: "/pro",
    vendor: "/store",
    rental_owner: "/rentals-manage",
    space_owner: "/spaces-manage",
    business_owner: "/business-manage",
  }[role];
  return key === "overview" ? home : `${home}?tab=${key}`;
}
