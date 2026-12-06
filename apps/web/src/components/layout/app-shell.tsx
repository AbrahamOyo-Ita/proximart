"use client";

import type { ReactNode } from "react";
import { BottomNav } from "./bottom-nav";
import { LeftRail } from "./left-rail";
import { TopBar } from "./top-bar";
import { AuthGate } from "./auth-gate";
import { useSessionStore } from "@/stores/session-store";

/**
 * Signed-in chrome: rail on tablet/desktop, tab bar on phones, shared top bar.
 * The main region carries the tab-bar offset so content is never hidden behind
 * the bar, and the skip link targets #main on every page.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const isAuthenticated = useSessionStore((state) => state.isAuthenticated);

  return (
    <div className="min-h-dvh bg-canvas">
      <LeftRail />
      <div className="md:pl-[var(--rail-width)]">
        <TopBar />
        <main
          id="main"
          className="pb-[calc(var(--tab-bar-height)+24px+env(safe-area-inset-bottom))] md:pb-10"
        >
          {isAuthenticated ? children : <AuthGate />}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
