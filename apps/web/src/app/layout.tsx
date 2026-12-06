import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "@/styles/globals.css";
import { AppProviders } from "@/components/layout/providers";
import { DevRoleSwitcher } from "@/components/layout/dev-role-switcher";
import { env } from "@/lib/env";

/**
 * Fonts are self-hosted (OFL) and loaded through next/font/local, which
 * generates size-adjusted fallback metrics — so switching from the fallback to
 * Inter does not reflow a single line. No Google Fonts request at runtime.
 */
const inter = localFont({
  src: "../fonts/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  display: "swap",
  weight: "100 900",
  fallback: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial"],
  adjustFontFallback: "Arial",
});

const bricolage = localFont({
  src: "../fonts/bricolage-grotesque-latin-700-normal.woff2",
  variable: "--font-bricolage",
  display: "swap",
  weight: "700",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(env.appUrl),
  title: {
    default: "Proximart — Calabar & Uyo, verified and delivered",
    template: "%s · Proximart",
  },
  description:
    "Book verified professionals, shop local stores, rent gear, book spaces and pay bills in Calabar and Uyo. One account, one Integrity Score, one Resolution Centre.",
  applicationName: "Proximart",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Proximart",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192" }],
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    siteName: "Proximart",
    title: "Proximart — Calabar & Uyo",
    description:
      "Verified professionals, local stores, rentals, spaces and bill payments for Calabar and Uyo.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0E4937",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" className={`${inter.variable} ${bricolage.variable}`}>
      <body className="min-h-dvh bg-canvas text-ink">
        <AppProviders>
          {children}
          <DevRoleSwitcher />
        </AppProviders>
      </body>
    </html>
  );
}
