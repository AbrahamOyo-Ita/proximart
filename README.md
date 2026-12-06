# Proximart

A booking, marketplace and bills PWA for Calabar and Uyo, Nigeria. One account for verified
professionals, local stores, used items, rentals, spaces, places and bill payments.

This repository currently contains the **foundation**: the design system, the data contract with a
full mock backend, the app shell, the public home page, a living style guide, and a PWA shell. Product
screens beyond those listed in [AGENTS.md](AGENTS.md) are the next milestone.

## Quick start

```bash
pnpm install
cp .env.example .env.local
pnpm dev          # http://localhost:3000
```

- `/` — public home
- `/design` — living style guide (every token and component state)
- `/sign-in`, `/sign-up` — phone-first auth flow against the simulated session
- `/home`, `/explore`, `/pay`, `/activity`, `/account` — signed-in shell (a clearly labelled demo
  session is one tap away)
- `/admin` — admin landing
- `/offline` — precached offline page

## Commands

| Command          | What it does                                    |
| ---------------- | ----------------------------------------------- |
| `pnpm dev`       | Next.js dev server (Turbopack)                  |
| `pnpm build`     | Production build (webpack, required by Serwist) |
| `pnpm start`     | Serve the production build                      |
| `pnpm lint`      | ESLint across the workspace                     |
| `pnpm typecheck` | `tsc --noEmit` across the workspace             |
| `pnpm test`      | Vitest unit tests (money, OTPInput)             |
| `pnpm e2e`       | Playwright (install browsers first)             |

## Layout

```
apps/web          Next.js app (routes, features, stores, data layer)
packages/ui       Design system: tokens, primitives, cards, illustrations
packages/shared   Zod schemas, types, labels, money maths — the contract
docs/             design-system.md and decision records
```

Read [AGENTS.md](AGENTS.md) before changing anything, and
[docs/design-system.md](docs/design-system.md) before changing anything visual.

## Money

Amounts are stored as **integer kobo** (`*_kobo`). Display divides by 100 once, through
`formatNaira()`:

```ts
new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});
```

## Current status

The mock data layer is the source of truth for every listing, and it is labelled as demo data. No
payments, messaging delivery, SMS or Supabase calls happen yet. The final delivery report lists every
file created and everything still outstanding.
