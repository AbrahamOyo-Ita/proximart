# Seller tools — build report

Branch `arena/0e23d8cf-proximart`. `tsc --noEmit`, `eslint src` (0 errors), `vitest` (92), and
`next build --webpack` are green. Every workspace route returns 200 on the running build.

---

## 1. Roles and workspaces

`Role` in `packages/shared` gained `rental_owner`, `space_owner` and `business_owner`. The session
store now carries `workspaces: WorkspaceRole[]` — the roles *this identity actually has* — and the
switcher renders only those. Demo accounts carry different combinations on purpose:

| Account | Workspaces |
| --- | --- |
| `ada@proximart.demo` | Customer |
| `emeka@proximart.demo` | Customer, Professional |
| `zainab@proximart.demo` | Customer, Vendor, Business owner |
| `iboro@proximart.demo` | Customer, Rental owner |
| `nneka@proximart.demo` | Customer, Space owner |
| `bassey@proximart.demo` | Customer, Business owner |

All use `Proximart123`. The switcher sits at the top of the left rail on desktop and inside the
account menu everywhere (a nested popover in a dropdown is a trap, so the menu gets links).

Routes: `/pro`, `/store`, `/rentals-manage`, `/spaces-manage`, `/business-manage`. Each is one screen
with tabs in the URL (`?tab=leads`), plus real routes where something gets sent to someone:
`/pro/leads/[id]` (quote builder), `/pro/bookings/[id]` (job runner), `/store/products/[id]`,
`/store/orders/[id]`, `/rentals-manage/items/[id]`, `/spaces-manage/spaces/[id]`.

## 2. Shared dashboard patterns

- **Overview** (`components/workspace/overview.tsx`): greeting, a "Today" list ordered by urgency
  with live countdowns (via `useSyncExternalStore`, so no hydration mismatch), four stat tiles with
  SVG sparklines and period change, the Integrity card with weighted factors and exactly one tip, and
  plan bars.
- **Availability** (`availability-toggle.tsx`): optimistic `onMutate` write, rollback on error with a
  toast that says the change did not stick. No save button.
- **Plan limits** (`upgrade-sheet.tsx`): Free/Basic/Pro with prices from `plan.tiers`, never
  hardcoded; a limit that blocks something renders "Limit reached — see what Basic adds" and the shell
  shows a banner when any bar is full.
- **Earnings** (`shared-panels.tsx`): pending / available / in transit / paid, next payout, history
  with failure reasons, payout account behind a password re-auth and an explicit 24-hour hold
  warning.
- **Tools**: invoice and receipt generator (pick a customer, line items, live total, preview, browser
  print), customer list with past spend, and a real QR poster (`qrcode.react`) pointing at the public
  profile.
- **Reviews**: filter all / unanswered / 1–2 stars, one reply per review with a 400-character counter
  and counter, and report with reasons.

## 3. Per role

**Professional** — leads inbox (distance, budget, age, photo count, quotes already sent, expiry);
quote builder with labour and materials line items, included/excluded materials, visit and transport
fees, duration, start date, correction period, deposit %, notes, expiry, a live total from kobo,
customer preview and a disabled "Draft with AI — Coming soon"; jobs with day/week/list and the runner
(Confirm → On the way with a live-location toggle and keep-the-app-open warning → Arrived → Start →
Complete, which requires after-photos); services editor; portfolio with drag reorder on desktop and
arrow buttons on touch; availability editor with weekly rules and date exceptions; analytics with the
view → enquiry → quote → booking funnel, response-time bars and area table.

**Vendor** — products as a table on laptops and cards on phones with stock steppers and
publish/pause; product editor with images (compress, remove, make cover), variants with per-variant
stock, and the AI button disabled; bulk import from pasted CSV or an uploaded file with per-row
validation before anything is created; inventory with low-stock alerts; orders board in five columns
with a 24-hour confirm countdown, and the same data as a filtered list on phones; deals with a
customers-eye preview; store profile with a live preview and follower counts.

**Rental owner** — items with hourly/daily/weekly pricing, deposit, late fee, replacement value,
damage rules and the ID-check switch; a month calendar per item with a block dialog; requests with a
12-hour countdown and automatic blocking on approval; rentals out with handover and return evidence
(photos + checklist) and an itemised deposit claim that cannot exceed the deposit.

**Space owner** — spaces list; editor with type, capacity, pricing unit, cleaning fee, caution,
minimum stay, check-in/out, house rules, cancellation policy and instant book; a per-date calendar
with editable nightly prices and blocking; reservations through confirm → check in → check out with
deposit release; long-stay enquiries.

**Business owner** — claimed place with weekly hours, special days, amenities, phone and WhatsApp;
menu sections and items; visitor reviews with replies; deals.

## 4. Files

| File | Purpose |
| --- | --- |
| `packages/shared/src/schemas/workspace.ts` | The whole seller-tools contract: workspaces, stats, today items, integrity, plans, payouts, invoices, customers, reviews, leads, quotes, bookings, services, portfolio, availability, analytics, products, orders, deals, store profile, managed rentals, blocks, requests, evidence, claims, spaces, days, reservations, enquiries, claimed place, visitor reviews, plus `blankProduct`, `blankRental`, `quoteTotals`. |
| `packages/shared/src/schemas/identity.ts` | Three new roles and their preview identities. |
| `packages/shared/src/auth.ts` | `run_business` use case; `AuthAccount.role` widened. |
| `apps/web/src/data/mock/workspace-data.ts` | Fixtures: Calabar/Uyo leads, jobs, products, orders, rentals, spaces, a restaurant, plans and integrity factors. |
| `apps/web/src/data/mock/workspace.ts` | Five repositories over one localStorage delta (`proximart.workspace.v1`). |
| `apps/web/src/data/mock/blocked-dates.ts` | Shared block store: the public listing and the owner calendar read the same dates. |
| `apps/web/src/features/{workspace,pro,store-tools,rental-manage,space-manage,business-manage}/queries.ts` | Hooks, including optimistic availability and plan upgrade. |
| `apps/web/src/components/workspace/*` | Shell, role switcher, overview, panels per role, detail screens, countdown, sparkline, plan sheet. |
| `apps/web/src/app/(app)/{pro,store,rentals-manage,spaces-manage,business-manage}/**` | Routes. |
| `apps/web/e2e/seller-tools.spec.ts` | The three journeys the brief asked for. |
| `apps/web/src/components/__tests__/workspace.test.tsx` | Smoke tests for the overview, reviews and earnings. |

## 5. Unfinished, and what it needs

- **Drag to block dates** is a month grid plus a date-range dialog, not drag-select. Drag needs a
  pointer library and a 44px touch story; the dialog works one-handed today.
- **Photo managers** handle add/remove/cover and compression, but product and space photos cannot be
  reordered beyond choosing a cover, and the space editor does not yet edit its gallery.
- **Print** marks one subtree (`printNode()`) so a poster or invoice prints alone; the shell, rail,
  tab bar and toasts carry `pm-print-hide`. Resolved after this report was written.
- **Draft autosave** exists for the customer request wizard only. Product, service and space editors
  warn on unsaved changes through the Discard control but do not persist a draft.
- **Deals preview** approximates the Home card; it is not the real `DealCard`.
- **Ask a question** opens `/chat`, which currently redirects to the conversation list — thread
  creation belongs to the messaging backend.
- **List pagination** is absent because the fixtures are small; the repos will need cursor pages.
- Playwright browsers are not installed here, so `seller-tools.spec.ts` is typechecked only.
