import { Compass, Home, ReceiptText, UserRound, Wallet } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** The Pay tab is the raised centre button on phones. */
  emphasis?: boolean;
};

export const APP_NAV: NavItem[] = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/pay", label: "Pay", icon: Wallet, emphasis: true },
  { href: "/activity", label: "Activity", icon: ReceiptText },
  { href: "/account", label: "Account", icon: UserRound },
];
