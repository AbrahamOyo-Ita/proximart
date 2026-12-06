# Customer app — build report

Branch `arena/0e23d8cf-proximart`, on top of the discovery checkpoint `cfcdf22`.
`tsc --noEmit`, `eslint src`, `vitest` (89) and `next build --webpack` are all green.

---

## 1. What a signed-in customer can do

Everything below runs against the mock repositories in `data/mock/customer.ts` and
`data/mock/pay.ts`. No backend, no network calls — but every action completes: the
state changes, the receipt appears, and the next screen reads the new state.

### Requests and quotes — `/activity/requests/new`, `/activity/requests/[id]`

| Thing | Behaviour |
| --- | --- |
| Wizard | Seven stages (`describe → details → photos → when → where → budget → review`). 400 ms debounced autosave into IndexedDB (`request:draft`), a "Draft restored" badge with a discard action, ≤6 compressed photos, an optional voice note via `MediaRecorder`. Sticky mobile footer with Back/Continue; submit lands on the request page. |
| Progress | Four steps with the current one marked, because "what happens next" is the question people actually ask. |
| Quotes | Cheapest first. Desktop comparison table, mobile snap-scroll cards. Selecting a quote shows the breakdown plus the 5% service fee. |
| Accept | Accept opens the test-payment sheet, and only after the sheet reports success does `accept.mutateAsync(quote_id)` run — the ordering is deliberate: no accepted quote without a held payment. |
| Decline | Reason chips, and the quote stays in the list marked declined. |

### Bookings — `/activity/bookings/[id]`

Timeline from `booking.events`, price from `booking.quote_breakdown` with the money
line that matters spelled out: **held by Proximart** until the customer is happy.
The three decisions are "It's done", "Needs a fix" (money stays held) and "There's a
problem" (records the decision, then opens a dispute pre-filled with the booking).
The review form posts rating, per-category scores, body (≥20 chars) and photos.

### Orders, rentals, spaces, disputes

`/activity` carries six tabs. Orders, rentals and spaces use their real repositories;
an empty tab says so and links to `/search?type=…` rather than inventing rows.
Disputes have a form (issue chips, desired outcome, ≥20 chars, ≤4 evidence photos)
and a detail page with the timeline, the decision (`outcome`, `amount_kobo`, `note`)
and an appeal.

### Chat — `/chat`, `/chat/[id]`

Conversation list with search, context badges (booking / order / quote) and unread
pills. The thread groups by day, marks read on open, shows outbox messages as
"Waiting for network" until the send resolves, listens to `online`/`offline`, renders
read receipts, has a safety banner about staying on-platform, and sends a voice note.
The details drawer shows the job context: reference, status, address (area only),
price held, and links to the booking.

### Notifications — `/notifications`

Today / This week / Earlier, category chips, per-row mark-read, mark all read, and a
settings panel: four channels (push, SMS, email, WhatsApp), seven categories, quiet
hours, plus an honest note that iPhone needs the PWA installed before Safari will
deliver push. Nothing pretends to subscribe to anything.

### Pay — `/pay`

Airtime, data, electricity and cable TV: network detection from the prefix (always
overridable), quick amounts, real data plans grouped daily/weekly/monthly, meter and
smartcard verification before the amount is enabled, a separate convenience-fee line,
and a review total. The test-outcome selector drives the three states the backend will
actually return — **successful**, **failed** and **confirming** — and the receipt
carries the prepaid token with copy and share. History lists receipts; Beneficiaries
can be reused.

### Home Active strip

`/home` gains a "Happening now" strip that only renders when something is genuinely
live — a booking today, a quote waiting, a delivery out, a rental due, a dispute that
needs a reply. No empty container. Points sit underneath it, linking to the account.

## 2. Files

| File | Purpose |
| --- | --- |
| `lib/request-draft.ts` | IndexedDB draft store, one key `request:draft`, validates the stored stage. |
| `components/activity/request-wizard.tsx` | Seven-stage wizard, debounced autosave, photos, voice note. |
| `components/activity/mock-checkout.tsx` | Test-payment sheet: review → processing → success/failed; a rejection lands on failed. |
| `components/activity/request-detail.tsx` | Progress, quote comparison, accept/decline. |
| `components/activity/booking-detail.tsx` | Timeline, held vs released money, decisions, review. |
| `components/activity/dispute-flow.tsx` | `DisputeForm` + `DisputeDetail` with appeal. |
| `components/chat/chat-list.tsx`, `chat-thread.tsx` | Conversation list and thread with outbox and details drawer. |
| `components/notifications/notification-centre.tsx` | Grouped feed, filters, settings. |
| `components/pay/pay-console.tsx` | Buy / History / Beneficiaries with receipts and tokens. |
| `components/home-app/active-strip.tsx` | Live items strip + points summary. |
| `features/activity/queries.ts` | 17 activity hooks. |
| `features/notifications/queries.ts` | Feed, preferences, mark-read. |
| `features/customer/queries.ts` | Active items, points, recently viewed, addresses. |
| `features/pay/queries.ts` | Plans, receipts, beneficiaries, verify, purchase. |
| `app/(app)/activity/**`, `chat/**`, `notifications/page.tsx`, `pay/page.tsx` | Routes. |

## 3. Deliberate limits

- **No real payments.** The sheet says "Test payment" in the title, a badge, the button
  label and the success headline. No card form collects a number.
- **No offline queue for money.** Chat queues a message; Pay refuses while offline and
  says why. Sending someone's airtime twice is worse than making them tap again.
- **No fake numbers.** Points, receipts and activity come from the mock repositories;
  where a repository has nothing, the UI is an empty state with a working next step.
- **Gated routes.** Every `(app)` route renders the sign-in gate for visitors, so the
  preview shows the gate until you sign in as `ada@proximart.demo` / `Proximart123`.

## 4. Backend still needed

Request photo/voice upload endpoints and cross-device draft sync; quote accept
transaction that holds payment atomically; per-domain timeline/receipt APIs; pay
purchase + webhook states (successful / failed / confirming / refunded) and token
retrieval; notification fan-out with channel and quiet-hour enforcement plus a real
push subscription endpoint; saved items and saved searches sync; points accrual and
redemption; security sessions (device list, revoke, 2FA enrolment).
