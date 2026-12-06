import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ONBOARDING_ROLE_LABELS, type OnboardingRole } from "@proximart/shared";
import { OnboardingGate } from "@/components/onboarding/onboarding-gate";

const ROLES = Object.keys(ONBOARDING_ROLE_LABELS) as OnboardingRole[];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ role: string }>;
}): Promise<Metadata> {
  const { role } = await params;
  const label = ROLES.find((entry) => entry === role);
  return {
    title: label ? `Set up — ${ONBOARDING_ROLE_LABELS[label]}` : "Set up",
    robots: { index: false },
  };
}

export default async function OnboardingPage({ params }: { params: Promise<{ role: string }> }) {
  const { role } = await params;
  if (!ROLES.includes(role as OnboardingRole)) notFound();

  return <OnboardingGate role={role as OnboardingRole} />;
}
