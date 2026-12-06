import type { Permission } from "@proximart/shared";
import {
  Activity,
  BadgeCheck,
  ClipboardList,
  Coins,
  CreditCard,
  Flag,
  Gauge,
  Headphones,
  LayoutGrid,
  Megaphone,
  MessagesSquare,
  ScrollText,
  Server,
  ShieldAlert,
  ShoppingBag,
  Star,
  Users,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** The console never renders a link the role cannot open. */
  permission: Permission;
};

export type AdminNavGroup = { label: string; items: AdminNavItem[] };

export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutGrid, permission: "dashboard.view" }],
  },
  {
    label: "People",
    items: [
      { href: "/admin/users", label: "Users", icon: Users, permission: "users.view" },
      { href: "/admin/verification", label: "Verification", icon: BadgeCheck, permission: "verification.view" },
      { href: "/admin/claims", label: "Business claims", icon: ShoppingBag, permission: "verification.view" },
      { href: "/admin/integrity", label: "Integrity score", icon: Gauge, permission: "integrity.view" },
      { href: "/admin/agents", label: "Agents", icon: Megaphone, permission: "users.view" },
    ],
  },
  {
    label: "Listings",
    items: [
      { href: "/admin/listings", label: "Listings", icon: ShoppingBag, permission: "listings.view" },
      { href: "/admin/catalog", label: "Places & categories", icon: ClipboardList, permission: "catalog.edit" },
      { href: "/admin/plans", label: "Plans", icon: Coins, permission: "plans.edit" },
    ],
  },
  {
    label: "Transactions",
    items: [
      { href: "/admin/transactions", label: "Bookings & orders", icon: Activity, permission: "transactions.view" },
      { href: "/admin/payments", label: "Payments", icon: CreditCard, permission: "payments.view" },
      { href: "/admin/pay", label: "Proximart Pay", icon: Wallet, permission: "pay.view" },
      { href: "/admin/promotions", label: "Promotions", icon: Megaphone, permission: "promotions.approve" },
    ],
  },
  {
    label: "Trust and safety",
    items: [
      { href: "/admin/reviews", label: "Reviews", icon: Star, permission: "reviews.decide" },
      { href: "/admin/disputes", label: "Resolution centre", icon: ShieldAlert, permission: "disputes.view" },
      { href: "/admin/reports", label: "Reports & fraud", icon: Flag, permission: "reports.decide" },
      { href: "/admin/community", label: "Community", icon: MessagesSquare, permission: "community.moderate" },
    ],
  },
  {
    label: "Support",
    items: [{ href: "/admin/support", label: "Tickets", icon: Headphones, permission: "support.reply" }],
  },
  {
    label: "Platform",
    items: [
      { href: "/admin/flags", label: "Feature flags", icon: Flag, permission: "flags.edit" },
      { href: "/admin/free-tier", label: "Free tier usage", icon: Server, permission: "free_tier.view" },
      { href: "/admin/audit", label: "Audit logs", icon: ScrollText, permission: "audit.view" },
    ],
  },
];
