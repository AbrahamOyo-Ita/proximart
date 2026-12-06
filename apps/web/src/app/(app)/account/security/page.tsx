import type { Metadata } from "next";
import { SecurityScreen } from "@/components/account/security-screen";

export const metadata: Metadata = {
  title: "Security",
  description: "Sessions, password, phone number and passkeys for your Proximart account.",
};

export default function SecurityPage() {
  return <SecurityScreen />;
}
