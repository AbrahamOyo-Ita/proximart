/**
 * Onboarding owns the whole screen: no site header, no footer, no cart drawer.
 * The flow draws its own bar with back, progress and "Save and exit".
 */
export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-canvas">{children}</div>;
}
