<div align="center">

<img src="apps/web/public/icons/icon.svg" alt="" width="88" height="88" />

# Proximart

**The marketplace that already knows your city.** Book a verified professional, buy from a shop
around the corner, rent a car for the weekend, hire a hall, find a place to eat, and pay a bill —
on one account, in Calabar and Uyo, Nigeria.

[![Next.js](https://img.shields.io/badge/Next.js-16.5-000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19.3-087ea4?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Tests](https://img.shields.io/badge/unit_tests-122_passing-2a7a62)](#testing)
[![Money](https://img.shields.io/badge/money-integer_kobo-ff5d00)](#money)

</div>

---

## What this is

One installable PWA with three front doors:

| Door          | Who                                                            | What they get                                                                                                                                   |
| ------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Customer**  | Anyone in Calabar or Uyo                                       | Home discovery, search with counts and filters, six listing types, requests and quotes, bookings, orders, rentals, spaces, cart, chat, disputes |
| **Workspace** | Professionals, stores, rental owners, space owners, businesses | A dashboard per role: jobs and leads, catalogue, availability, blocked dates, opening hours, earnings and payouts, reviews                      |
| **Console**   | Proximart staff (8 roles)                                      | 21 operational sections — moderation, verification, payments, refunds, Proximart Pay, Resolution Centre, support, catalog, plans, flags, audit  |

The repository is a **front-end with a complete, validated data contract** and a mock backend that
behaves like a real one: latency, pagination, cursors, failures, mutations that persist for the
session. The Supabase implementation is deliberately absent — see [honest status](#honest-status).

## Quick start

```bash
# Node >= 20.9, pnpm 12 (packageManager is pinned)
pnpm install
cp .env.example .env.local
pnpm dev                 # http://localhost:3000
```

`pnpm dev` uses Turbopack. Production builds use webpack because Serwist needs it:

```bash
pnpm build && pnpm start
```

No keys, accounts, or network access are required to run any screen.

### Places worth opening first

| Route                                    | Why                                                                      |
| ---------------------------------------- | ------------------------------------------------------------------------ |
| `/`                                      | The public home: discovery tabs, live filters, the area map, deals       |
| `/design`                                | The living style guide — every token, contrast ratio and component state |
| `/search?q=plumber&city=calabar`         | Search with counts, facets and the map                                   |
| `/pro/<id>`, `/rent/<id>`, `/space/<id>` | Server-rendered detail pages with pricing that reacts to your dates      |
| `/home`                                  | The signed-in app shell (demo session, one tap)                          |
| `/workspace`                             | Pick any provider role, switch personas, see a role-specific dashboard   |
| `/admin`                                 | The operations console; switch staff roles to see permissions change     |

## Architecture

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│  apps/web — Next.js App Router                                            │
│                                                                             │
│  app/(public)   app/(app)   app/(onboarding)   app/(auth)   app/(admin)      │
│        │            │             │                │             │           │
│        └────────────┴─────────────┴────────────────┴─────────────┘           │
│                                   │                                          │
│                    components/** (server + client)                           │
│                                   │  hooks only                              │
│                    features/**/queries.ts  ── TanStack Query ──┐             │
│                                   │                            │             │
│                    ┌──────────────▼──────────────┐             │             │
│                    │  data/index.ts              │             │             │
│                    │  repositories  (one switch) │◄────────────┘             │
│                    └──────────────┬──────────────┘                           │
│                                   │                                          │
│         ┌─────────────────────────┴────────────────────────┐                 │
│         │ mockRepositories (today)   supabaseRepositories  │                 │
│         │ fixtures + session state    (next milestone)     │                 │
│         └──────────────────────────────────────────────────┘                 │
└───────────────────────────────────┬─────────────────────────────────────────┘
                                    │  types + Zod + money + labels
                        ┌───────────▼───────────┐     ┌──────────────────────┐
                        │  packages/shared      │◄────│  packages/ui         │
                        │  the contract         │     │  tokens + primitives │
                        └───────────────────────┘     └──────────────────────┘
```

Three rules make that diagram hold:

1. **UI never imports `data/`.** Components call feature hooks (`features/<domain>/queries.ts`);
   only those files may touch `repositories`. Enforced by ESLint, not convention.
2. **`packages/shared` is the contract.** Every entity is a type; every entity that crosses a
   boundary has a Zod schema; every status has one label table.
3. **`packages/ui` owns every visual decision.** No colour, radius, shadow or type ramp is invented
   in a page.

### Data flow, end to end

```text
page.tsx (server)  →  queries.ts (client hook)  →  repositories.admin.dashboard("30d")
                                                        │
                        simulate(latency, failure)  ────┤  mock: fixtures + per-session writes
                                                        ▼
                                              DashboardSection renders
```

`useAdminDashboard` is keyed by its range, so switching 7/30/90 days refetches rather than
relabelling stale numbers.

## The data layer

- **One switch.** `apps/web/src/data/index.ts` chooses mock or Supabase. `NEXT_PUBLIC_DATA_SOURCE=supabase`
  throws a clear error rather than silently serving fixtures in production.
- **One clock.** `DEMO_NOW = 2026-12-06T09:00:00Z`; every fixture, age label, SLA and "today" derives
  from it, so the dashboard, audit log and a Playwright run agree about what "now" means.
- **Honest failure.** `NEXT_PUBLIC_MOCK_FAILURE_RATE` injects request failures so error and retry
  states are part of the demo, never an afterthought.
- **No numbers without a row.** Every KPI, chart and "needs attention" item is counted from fixtures
  that exist; the dashboard's regression test recounts each tile independently and fails on a
  hardcoded value.

Swap in a real backend by implementing the `Repositories` interface in `apps/web/src/data/types.ts`
(≈30 repositories) and adding a case to the switch. Nothing above the data layer changes.

## Design system

Tokens live in `packages/ui/src/styles/tokens.css`; the reasoning lives in
[docs/design-system.md](docs/design-system.md), including a measured contrast table. Highlights:

- **Brand:** teal `#2a7a62` / ink `#0e4937`, lime `#c6ed92` as surface and halo, orange `#ff5d00` as
  a signal. Lime is never text on white (2.29:1); orange never carries body copy.
- **Focus:** a 2px teal line plus a lime halo. The brief's lime-only ring measured 1.52:1, below the
  3:1 WCAG 1.4.11 requires, so the pair ships instead.
- **Targets:** every interactive control is at least 44×44, including small buttons and table
  checkboxes.
- **Every state, everywhere:** default, hover, pressed, focus-visible, loading, disabled, error,
  selected are rendered on `/design`.

### Pickers are ours, never the browser's

`<select>`, `input[type=date]`, `type=time`, `type=month` and `type=week` are **lint errors**
(`no-restricted-syntax` in `apps/web/eslint.config.mjs`). Native widgets cannot carry the brand, they
reorder dates by locale, ignore the 44px target, and their popups cannot be styled. In their place:

| Control           | Behaviour                                                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `Select`          | Radix listbox: portalled, type-ahead, arrow keys, 320px max width                                                                          |
| `Combobox`        | Filterable list for areas, banks, categories                                                                                               |
| `DatePicker`      | Button + popover `Calendar`; value `YYYY-MM-DD`, label `Sun, 6 Dec 2026`; `min`/`max` disable days; six-week grid so the panel never jumps |
| `TimePicker`      | 12-hour grid (15/30/60-minute steps) over a 24-hour value; an off-grid saved time is kept, not dropped                                     |
| `DateRangePicker` | Fourteen-day strip with booked nights disabled and a conflict message                                                                      |

The calendar is one tab stop per month: arrows move a day or a week, `PageUp`/`PageDown` change
month, and only the focused cell is tabbable — 42 buttons that do not trap a keyboard user.

## Admin console and permissions

`/admin` has 21 sections behind **one permission table** (`ADMIN_PERMISSIONS` in
`packages/shared/src/schemas/admin.ts`) and a role switcher for the eight staff roles. Every action
that moves money or removes access is gated twice: the control is hidden without the permission, and
the mutation re-checks it.

- Full matrix, 40 permission rows: [docs/admin-permissions.md](docs/admin-permissions.md)
- Refunds need `payments.refund` (finance or super admin); permanent bans and forced transaction
  states need `users.ban` / `transactions.force_state`; flags and agents are super-admin only.
- Destructive actions require a typed reason and, for permanent bans, the account name. Every write
  records an audit entry with before/after.

**One console component, twenty tables.** `AdminDataTable` provides search, filters, sorting, cursor
pagination, row selection, bulk actions, column visibility, keyboard movement (`j`/`k`, `Enter`, `/`)
and CSV export. `⌘K` opens the console search.

## Testing

```bash
pnpm typecheck    # tsc --noEmit, every package
pnpm lint         # ESLint, including e2e/
pnpm test         # Vitest: 13 files, 122 tests
pnpm build        # next build --webpack
pnpm e2e          # Playwright (see note)
```

What the unit tests actually pin down:

| Area                  | Tests                                                                                                 |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| Money and pricing     | kobo formatting, hourly/daily/nightly pricing, minimums, delivery, space quotes, rounding rules       |
| Date and time pickers | six-week Monday-first grid, 31 February rejected, 12-hour labels, off-grid times, open/choose/min-max |
| Admin dashboard       | every KPI, chart and attention count recounted from fixtures; range switching                         |
| Permissions           | each role against each permission; the matrix is data, and it is tested                               |
| Auth flow             | OTP input, phone validation, session store transitions                                                |

> **Playwright note.** The specs in `apps/web/e2e/` are complete and typechecked, but browsers are
> not installed in this environment, so the suite has not been executed here. It is not claimed as
> passing.

## Money

Amounts are integer **kobo** everywhere (`*_kobo`). Display divides by 100 once, in one place:

```ts
new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
}).format(kobo / 100); // 4500000 → ₦45,000
```

No float arithmetic on money, no rounding at the edge, no currency string in a schema.

## Repository map

```text
apps/web
  src/app              routes, grouped by audience: (public) (auth) (onboarding) (app) (admin)
  src/components       composed UI, grouped by domain; server components by default
  src/features         queries.ts hooks + __tests__ per domain — the only door to data/
  src/data             repositories interface, mock implementation, fixtures, demo clock
  src/stores           Zustand: session, city, UI, admin role
  src/lib              pure helpers: money, contrast, area coordinates, params
  e2e                  Playwright specs (typechecked)

packages/shared        Zod schemas, types, labels, permission table, pricing maths
packages/ui            tokens, Tailwind preset, 50 primitives and cards, illustrations
docs/                  design system, permission matrix, build reports per milestone
```

## Commands

| Command           | What it does                                    |
| ----------------- | ----------------------------------------------- |
| `pnpm dev`        | Dev server (Turbopack)                          |
| `pnpm build`      | Production build (webpack, required by Serwist) |
| `pnpm start`      | Serve the production build                      |
| `pnpm lint`       | ESLint across the workspace                     |
| `pnpm typecheck`  | `tsc --noEmit` across the workspace             |
| `pnpm test`       | Vitest unit tests                               |
| `pnpm test:watch` | Vitest in watch mode                            |
| `pnpm e2e`        | Playwright end-to-end                           |
| `pnpm format`     | Prettier, including Tailwind class sorting      |

## Honest status

This build is a **product and interface, not a running marketplace**. That distinction is visible in
the UI: a demo banner on every signed-in surface, `DemoBadge` on seeded records, and no success toast
for anything that did not actually happen.

**Real and working**

- Every route in the app: 46 static routes and the dynamic detail pages, server-rendered where it matters
- Filters, sorting, cursor pagination and infinite lists over the mock repositories
- Pricing engines (professional, rental, space, delivery) with tests
- Mutations that persist for the session: requests, quotes, bookings, cart, reviews, disputes, console actions
- The permission table, the admin console and its audit trail
- The design system, tokens and the contrast contract

**Simulated, and labelled as such**

- Payments, payouts and refunds (state changes only; no money moves)
- Messaging delivery, SMS and push (messages persist locally; nothing is sent)
- Verification documents (masked numbers; no upload, no signed URL)
- The map (real MapLibre rendering over OpenFreeMap tiles; distance filtering is still city-wide)
- Photography: AI-generated demo photos, documented in [docs/design-system.md](docs/design-system.md#imagery); the production build needs licensed photography of real people and places

**Not built**

- Supabase repositories and staff authentication (roles switch client-side today; server-side
  enforcement is a backend task)
- Append-only audit storage, durable uploads, Paystack integration, reconciliation ingestion
- Dispute messaging between parties, SLA jobs, ticket sync, flag evaluation, notification fan-out
- Checkout: the cart stops before payment because no payment backend exists
- Voice search and "draft with AI" — both labelled **Coming soon** in the UI rather than faked

**Next, in order:** staff auth + server-enforced permissions → Supabase repositories → Paystack
charges and refunds → dispute messaging and SLA jobs → checkout → distance and radius search.

## Documentation

| Document                                                   | Contents                                                       |
| ---------------------------------------------------------- | -------------------------------------------------------------- |
| [AGENTS.md](AGENTS.md)                                     | Engineering contract: stack, folder ownership, 10 hard rules   |
| [docs/design-system.md](docs/design-system.md)             | Tokens, measured contrast, typography, motion, every primitive |
| [docs/admin-permissions.md](docs/admin-permissions.md)     | 40 permission rows across 8 staff roles                        |
| [docs/auth-report.md](docs/auth-report.md)                 | Auth and onboarding decisions, gaps and next steps             |
| [docs/customer-app-report.md](docs/customer-app-report.md) | Requests, bookings, disputes, chat, notifications, Pay         |
| [docs/seller-tools-report.md](docs/seller-tools-report.md) | Role workspaces and their dashboard logic                      |
| [docs/home-page-report.md](docs/home-page-report.md)       | Home page structure, data and honesty rules                    |

## Principles

1. **Every number carries its time range**, and every number is countable from data that exists.
2. **No dead end wears a success message.** If it is not built, the interface says so.
3. **Accessibility is a build step:** WCAG 2.2 AA, visible focus, 44px targets, reduced motion,
   real labels, keyboard paths for every pointer path.
4. **Small diffs, clear messages.** One logical change per commit; root cause before fix.
5. **The demo clock is the only "now".** Reproducible screenshots and tests depend on it.

---

<div align="center">
<sub>Built for Calabar and Uyo. Naira in kobo, dates in daylight, data in one place.</sub>
</div>
