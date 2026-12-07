# AGENTS.md

Proximart is a booking, marketplace and bills PWA for Calabar and Uyo, Nigeria. This document is the
contract for anyone — human or agent — changing this repository. Read it before the first commit.

---

## 1. Product in one paragraph

One account to book verified professionals (plumbers, electricians, tailors, photographers…), shop
local stores, buy and sell used items, rent equipment, book spaces, find places, and pay for airtime,
data, electricity and TV. Trust is the product: a **Verification Badge** says what Proximart checked,
and an **Integrity Score** (0–100) says how someone actually behaves. Money is Naira, held in integer
kobo.

Cities: Calabar (Cross River) and Uyo (Akwa Ibom). The currency is NGN, the phone format is Nigerian,
and the language is Nigerian English — direct, warm, never salesy.

---

## 2. Stack

| Concern      | Choice                                                                                 |
| ------------ | -------------------------------------------------------------------------------------- |
| Repo         | pnpm workspaces (`apps/*`, `packages/*`)                                               |
| App          | Next.js 16 App Router, React 19, TypeScript strict                                     |
| Styling      | Tailwind v4 with `@theme` tokens (no `tailwind.config`), CSS variables for every value |
| Components   | shadcn/ui patterns on Radix, vendored into `packages/ui`                               |
| Motion       | `motion/react`                                                                         |
| Server state | TanStack Query (hooks in `apps/web/src/features`)                                      |
| UI state     | Zustand (`apps/web/src/stores`) — never server data                                    |
| Forms        | React Hook Form + Zod (schemas from `packages/shared`)                                 |
| Icons        | lucide-react, 1.75 stroke, 20px default                                                |
| Fonts        | `next/font/local` — Inter (variable) for UI and display, display set tight at 600      |
| Data         | Mock repositories today; Supabase is the planned backend                               |
| PWA          | Serwist service worker + web app manifest                                              |
| Tests        | Vitest + Testing Library (unit), Playwright (E2E)                                      |

---

## 3. Folder ownership

```
apps/web/src/app          routes (route groups: (public) (auth) (app) (admin))
apps/web/src/components   app-specific composition (layout, home, auth, …)
apps/web/src/features     one folder per domain, each exporting queries/hooks
apps/web/src/lib          cross-cutting helpers (money, dates, env, routes, contrast)
apps/web/src/data         repositories + mock implementation  ← FRONTEND-ONLY BOUNDARY
apps/web/src/stores       Zustand (session, UI preferences)
packages/ui               design system: tokens, primitives, listing cards, illustrations
packages/shared           schemas, types, labels, money maths  ← SHARED CONTRACT
docs/                     design system + decision records
```

**Ownership rules**

- `packages/ui` and `apps/web` are frontend. They may be changed freely by frontend work.
- `packages/shared` is a **contract**. Changing a schema or label means both sides change together:
  update the schema, the mock seed, the query hooks, and any Supabase migration in the same PR.
- `supabase/` (when it lands) is backend: SQL migrations, RLS policies, edge functions. Frontend
  never writes SQL; backend never imports React.
- `apps/web/src/data` is the only place that knows _how_ data is fetched. Nothing outside it may
  import a repository.

---

## 4. Coding rules

1. **TypeScript strict, no `any`.** `noUncheckedIndexedAccess` is on, so array access returns
   `T | undefined` — handle it. Prefer `unknown` + a narrowing parse over a cast.
2. **Money is integer kobo.** Field names end in `_kobo`. Divide by 100 exactly once, at the display
   boundary, via `formatNaira()` from `@proximart/shared`. Never store float Naira, never do currency
   maths inline. Format with
   `Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 })`.
3. **Tokens only.** No hex, `rgb()`, or arbitrary colour in a component. Colours come from
   `packages/ui/src/styles/tokens.css` so a dark theme stays possible. Never add `next-themes`; the
   app is light-only by decision, not by accident.
4. **Every state, every time.** Default, hover, pressed, focus-visible, loading, disabled, error,
   selected. Screens need loading, empty **and** error states. A button that does nothing is a bug;
   if a feature is not built, say so in the UI and disable the control with an explanation.
5. **Accessibility is a gate, not a pass.** WCAG 2.2 AA minimum, 44×44 targets, labels on every
   control, `aria-label` required on icon-only buttons, focus visible everywhere, no colour-only
   signals. Run the design page with a screen reader before shipping a primitive.
6. **No secrets in the repo.** Only `NEXT_PUBLIC_*` values reach the browser. Anything with a service
   key belongs in the backend environment, never in `apps/web`.
7. **UI never imports from `data/`.** Components call feature hooks (`features/<domain>/queries`).
   Enforced by ESLint (`no-restricted-imports`); do not disable it outside `queries.ts`.
8. **Server vs client.** `packages/ui` is a client module. Server components must not call functions
   exported from it (`cn`, `illustrate`, …) — import `@/lib/cn` instead.
9. **Images.** Local SVG only; no stock photos, no `next/image` for local SVG unless optimised. Alt
   text is empty for decorative art and mandatory for content images.
10. **Honesty.** Demo data is labelled. Mocked flows say they are mocked. Never ship a success toast
    for an action that did not happen.

---

## 5. Data layer

```
repos.professionals.list(filters, cursor) -> Promise<{ items, next_cursor, total }>
repos.professionals.getBySlug(slug)        -> Promise<Professional | null>
```

- Every list method takes `(filters, cursor)` and returns a cursor page; `limit` is capped at 48.
- Failures throw `RepoError` with a `code` (`network`, `not_found`, `unauthorized`, `rate_limited`,
  `server`). TanStack Query does not retry non-retryable codes.
- The mock adds 300–900ms latency and a 3% failure rate (`NEXT_PUBLIC_MOCK_FAILURE_RATE`), and is
  **off** during SSR and tests so the build is deterministic.
- `NEXT_PUBLIC_DATA_SOURCE=mock` today. `supabase` is reserved and currently throws a clear error.
- Every seeded row has `is_demo: true`. The "Demo" badge only renders when
  `NEXT_PUBLIC_SHOW_DEMO_BADGE=true`.

---

## 6. Design language in five lines

Calm, premium, local, trustworthy — never template-like. Teal structure, lime energy, orange only as
a signal (deals, cart badge, one hero word) and never as body text on white. Beige for warmth, white
surfaces, soft shadows only. Generous spacing, tight display tracking, borders that are 1px and
quiet. Full detail, tokens and measured contrast live in [`docs/design-system.md`](docs/design-system.md).

---

## 7. Commands

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build        # production build (webpack, required by Serwist)
pnpm start        # serve the build
pnpm lint
pnpm typecheck
pnpm test         # Vitest
pnpm e2e          # Playwright (needs `pnpm exec playwright install` once)
pnpm format
```

`pnpm dev` uses Turbopack; Serwist is disabled outside production. `next build` runs with
`--webpack` because `@serwist/next` hooks the webpack pipeline.

---

## 8. Definition of done

- `pnpm typecheck`, `pnpm lint`, `pnpm test` clean.
- New screens have loading, empty and error states, and were viewed at 360px, 768px and 1280px.
- No horizontal scroll at 360px; no layout shift when data arrives.
- New tokens or components are added to `/design` and to `docs/design-system.md`.
- Every file created, and anything left unfinished, is reported plainly — never described as working
  when it is not.
