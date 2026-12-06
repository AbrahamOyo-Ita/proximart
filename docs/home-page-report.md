# Home page — build report

Branch `arena/0e23d8cf-proximart`, commit `de60ad2` (on top of `d1235b6`).
69 files: 42 added, 22 changed, 5 removed. `tsc`, `eslint`, `vitest` (26), `next build --webpack` all green.

---

## 1. What is on the page

`/` is a server shell that reads `?tab=` and the filters, so the first paint is the state the
address bar describes. Everything interactive is a client island.

| Block | Behaviour |
| --- | --- |
| Header | `PublicHeader`: transparent over the hero, white + 1px line + `shadow-sm` after 24px scroll, 240ms. Logo, city switcher (lg), search (md), cart, Sign in, Create account (lg). Phones keep logo, search, cart, compact Sign in; the city control moves next to the mobile search field. |
| Hero | Six slides, exact copy from the brief. 46/54 split at `lg`, min-height `calc(100svh - var(--header-height))` capped at 760px, image first on phones at 4:3. Per-slide eyebrow chip, masked per-word headline with the orange hand-drawn underline (`pathLength`), body ≤52ch, primary + secondary CTA, three-item trust row. Autoplay 6.5s, outgoing fade+up 12px/220ms with 40ms stagger, incoming from 16px/450ms with 60ms stagger, image crossfade 1.04→1 over 1.2s plus a 6s Ken Burns drift. Six segment indicators fill over the cycle, click to jump, ←/→ when focused, swipe on touch, pause on hover / focus-within / hidden tab, a real pause button, and a reduced-motion path with no autoplay, no masks and no drift. The live region speaks only on manual change. |
| Search | `HeroSearchField` inside the hero on desktop, directly under it on phones. Rotating placeholder every 3s (the five phrases). Opens the palette (bottom sheet on phones, panel from `sm`): recent searches from localStorage, grouped suggestions with thumbnails, ↑ ↓ Home End, "Ask Proximart" marked Coming soon, 200ms debounce, Enter → `/search?q=`. |
| Tabs | All, Services, Marketplace, Used, Rentals, Spaces, Places, Pay. Sticky under the header, Motion `layoutId` pill, horizontal scroll with masked fade edges, 240ms crossfade, URL state via `router.replace(..., { scroll: false })`, arrow-key navigation, tab bar scrolled back into view when it was above the fold. |
| Filters | Category chips per tab, sort menu, "Near me" (asks for location only on tap), Filters sheet (price, distance, rating, verified only, availability). Active filters render as removable chips. Everything lives in the URL. |
| All feed | 8 round quick tiles → Deals snap carousel with countdown chips → Top professionals (1/2/3/4 cols at 360/640/1024/1280, one card badged "New provider" from `created_at`) → Fresh in the marketplace (new + used interleaved, condition badges, Add to cart / Make an offer) → Gear to rent (per day + deposit) → Spaces free this week (next free weekend) → Open now near you (open/closed + hours) → Pay strip → Safety (three columns, live Integrity ring demo) → Earn band (four roles to sign-up). Every section fades and rises 12px once, 40ms stagger, off under reduced motion. |
| Browse tabs | Infinite grid, skeletons at final size, "Load more" + auto-fetch sentinel, empty copy exactly "We could not find a match nearby. Try another area or increase your search distance.", error + Retry, and a List/Map toggle for Services, Rentals, Spaces and Places. |
| Pay tab | Four category tiles, real data plans per network side by side, "Sign in to buy". |
| Cart | Header icon with an orange count badge. Right drawer on laptops, bottom sheet on phones, per-store grouping with verification badge, per-store subtotal, delivery/pickup, steppers, remove + undo toast, total. Visitors can add. Empty state uses the `empty-cart` illustration. |
| Gating | Browse, search, filter, open a card and add to cart need no account. Save, make an offer, request a quote, list/sell, buy data, pay a bill and checkout open `AuthSheet` with the intent in the title, persist the intent to sessionStorage, and continue the action after sign-in with a confirming toast. |

---

## 2. Files

### Created — app

| File | Purpose |
| --- | --- |
| `apps/web/src/app/(public)/page.tsx` | Rewritten home: parses the URL, checks the six hero files on disk, renders hero + search + `HomeBrowse`. |
| `apps/web/src/app/(public)/search/page.tsx` | `/search?q=`, so the palette and every card link land somewhere real. |
| `apps/web/src/app/(public)/help/page.tsx` | Help Centre. |
| `apps/web/src/app/(public)/terms/page.tsx` | Terms. |
| `apps/web/src/app/(public)/privacy/page.tsx` | Privacy notice. |

### Created — components

| File | Purpose |
| --- | --- |
| `components/hero/hero-slides.ts` | The six slides (copy, icons, CTAs, image paths) and the trust row. One file to edit when copy or art changes. |
| `components/hero/hero-carousel.tsx` | Autoplay, pause, keyboard, swipe, indicators, masked headline, crossfade, live region. |
| `components/hero/hero-media.tsx` | `next/image` when the photo exists, composed beige placeholder with the filename when it does not; Ken Burns wrapper. |
| `components/home/home-browse.tsx` | The tabs island: sticky tablist, URL writes, crossfade, content switch. |
| `components/home/tab-context.tsx` | Tab + filters context for the feed below. |
| `components/home/section-header.tsx` | `Reveal` (once-per-page rise) and `SectionHeader` (title, description, See all). |
| `components/home/section-data.tsx` | One loading → skeleton / error → retry / empty → words wrapper for every section. |
| `components/home/listing-grids.tsx` | `ProfessionalGrid`, `ProductGrid`, `RentalGrid`, `SpaceGrid`, `PlaceGrid` and the shared 1/2/3/4 column class. |
| `components/home/use-listing-actions.ts` | Save, add to cart and make an offer wired once, with the right auth intent. |
| `components/home/filter-bar.tsx` | Category chips, sort, Near me, Filters trigger. |
| `components/home/filters-sheet.tsx` | Filter sheet with a draft that applies on "Show results", plus the removable active-filter chips. |
| `components/home/browse-results.tsx` | Infinite grid, sentinel, map toggle, static map panel, empty and error states. |
| `components/home/sections/quick-links.tsx` | Round quick tiles and the deals rail with countdowns. |
| `components/home/sections/discovery.tsx` | Professionals, marketplace, rentals, spaces and places sections. |
| `components/home/sections/pay-strip.tsx` | The four pay tiles with the network/plan preview. |
| `components/home/sections/pay-tab.tsx` | The Pay tab: strip plus a plan column per network. |
| `components/home/sections/safety.tsx` | Verified providers, Integrity Score with an interactive ring, Resolution Centre. |
| `components/home/sections/earn-band.tsx` | Beige earn band, four roles into sign-up. |
| `components/search/search-field.tsx` | The hero/phone search field with the rotating placeholder. |
| `components/search/search-command.tsx` | The palette: recents, grouped suggestions, keyboard model. |
| `components/search/search-results.tsx` | Results across six kinds on `/search`. |
| `components/cart/cart-button.tsx` | Header cart trigger with the count badge. |
| `components/cart/cart-drawer.tsx` | The cart (drawer/ sheet), grouping, steppers, remove + undo, totals, gated checkout. |
| `components/cart/use-cart-actions.ts` | Add/update with toasts and an undo affordance. |
| `components/auth/auth-sheet.tsx` | Intent-titled sign-in sheet; runs the queued action on success. |
| `components/layout/prose-page.tsx` | Shared reading layout for help/terms/privacy. |

### Created — plumbing, data, tests

| File | Purpose |
| --- | --- |
| `lib/home-params.ts` | Tab ids, filter parsing, URL serialisation, active-filter counting. |
| `lib/cart-items.ts` | `cartItemFromProduct` (price snapshot) and `groupCartByStore`. |
| `lib/recent-searches.ts` | localStorage recents, `try/catch` tolerant. |
| `stores/auth-intent-store.ts` | Intent type, phrase table, sessionStorage persistence. |
| `hooks/use-require-auth.ts` | `useRequireAuth`, the queued action, `intentHeadline`. |
| `hooks/use-debounced-value.ts`, `hooks/use-rotating-phrase.ts` | Debounce and the rotating placeholder. |
| `features/search/queries.ts` | Grouped suggestions across six repositories. |
| `features/browse/queries.ts` | One infinite query for every browse tab. |
| `data/demo-clock.ts` | Deal countdowns and the next free weekend, derived from `DEMO_NOW` so server and client agree. |
| `packages/ui/src/components/deal-card.tsx` | Deal card: image, badge, countdown chip, merchant, Save. |
| `apps/web/e2e/home.spec.ts` | Seven Playwright specs (see §4). |

### Changed

| File | Change |
| --- | --- |
| `components/layout/public-header.tsx` | Rewritten: scroll state at 24px, lg city switcher, md search with ⌘K, mobile search icon, cart, Sign in, lg Create account, skip link. |
| `components/layout/providers.tsx` | Mounts `AuthSheet` and `CartDrawer` once for the app, both dynamically imported so neither is in the first load. |
| `components/layout/site-footer.tsx` | Four columns (Explore, Trust, Earn, Company), both cities, disabled social channels with the reason, "© Proximart", preview note. |
| `packages/ui/src/components/listing-cards.tsx` | `ProfessionalCard.badge`, `ProductCard.onMakeOffer`, `ProductCard.mediaBadge`, `ProductCard` add-to-cart only for new stock, `SpaceCard.availabilityLabel`. |
| `packages/ui/src/illustrations/index.tsx` | `verified-providers`, `integrity-score`, `resolution`. |
| `packages/ui/src/index.ts` | Exports `DealCard`. |
| `data/mock/random.ts` + five seeds + `data/config.ts` + `data/mock/integrity.ts` | One `DEMO_NOW = 2026-12-06T09:00Z` drives every seeded date, so deals are live and countdowns are stable. |
| `data/index.ts` | Re-exports the demo clock. |
| `features/query-keys.ts` | `browse.list(kind, filters)`. |
| `lib/routes.ts` | `searchHref`, `signUpHref`. |
| `lib/analytics.ts` | `search_submitted`, `hero_slide_viewed` (the union is closed, so both had to be declared). |
| `styles/globals.css` | `pm-hero-progress`: CSS-driven indicator that freezes exactly where it was paused. |
| `packages/{shared,ui}/package.json` | `"sideEffects": false` — both are pure ESM libraries. |

### Removed

`components/home/{hero,category-grid,trust-band,deals-rail,featured-professionals}.tsx` — superseded by the
new hero and the section files. Nothing imported them.

---

## 3. Verification

| Check | Result |
| --- | --- |
| `pnpm exec tsc --noEmit` | clean |
| `pnpm run lint` | clean (0 problems) |
| `pnpm exec vitest run` | 26 passed |
| `pnpm exec next build --webpack` | success; `/` and `/search` are dynamic (ƒ), everything else static (○) |
| `pnpm exec playwright test --list` | 28 tests in 2 files parsed |
| Route sweep on `next start` | `/`, `/?tab=…` for all eight tabs, `/?tab=marketplace&category=perfumes`, `/?tab=places&open=1`, `/search?q=plumber`, `/help`, `/terms`, `/privacy`, `/design`, `/explore`, `/sign-in` → all 200, 5–50ms locally |
| Server HTML | Hero slide 1, all section headings, the tablist and the filter row are in the initial HTML (no client-only home page) |

### Numbers

| Metric | Measured | Target |
| --- | --- | --- |
| First-load JS, home | **465 KB gz** (426 KB without the legacy polyfill bundle) | < 170 KB |
| HTML, home | 131 KB (includes the seeded first screen) | — |
| TTFB, local `next start` | 20–50 ms | — |

The JS target is **not met**; see §4.1 for the breakdown and the plan.

---

## 4. Not finished

1. **First-load JS is 465 KB gz, not 170 KB.** Rough composition: React 19 + Next runtime 131 KB,
   motion 36 KB, Radix primitives ~50 KB, the seed database ~30 KB (the mock repositories run in the
   browser), zod 26 KB, sonner 11 KB, the rest is app code. A prose route such as `/terms` measures
   426 KB too, so the weight is in the root layout, not the home page. Three concrete reductions, in
   order of value:
   - move the display-label maps out of `packages/shared/src/schemas/*` into a zod-free module, so a
     screen that needs labels stops pulling the schema runtime (~26 KB, no behaviour change);
   - make the seed modules load per domain (`await import`) so the browser only holds the data it is
     looking at (~30 KB on this screen);
   - replace the Radix sheet/dialog on this route with a lighter primitive or lazy-load them behind
     the first interaction (~20 KB).
   Even all three land near 340 KB; the 170 KB figure needs a smaller component stack than Radix +
   Motion, which is a design-system decision rather than a page fix.
2. **Hero photographs are missing.** All six render the designed placeholder (beige panel, slide icon,
   the exact filename, "Photography for this slide is not in the repository yet"). See §5.
3. **No browser was available in this environment**, so the Playwright specs are written but not run,
   and nothing here has been checked at 360/390/768/1024/1280/1440 by eye. LCP/CLS are therefore
   unmeasured; the structure is built for them (server HTML, reserved heights, `priority` on slide 1
   only, correct `sizes`).
4. ~~**Map view is a designed placeholder**, not a map~~ — resolved: the home browse tabs now render
   the same MapLibre `MapResults` as `/search` (clustered area pins, card/pin selection, WebGL
   fallback). Distance filtering is still city-wide and still labelled as such.
5. **Distance filtering is disabled with an explanation** in the filter sheet. The repositories have no
   coordinates yet, and a distance control that silently changed nothing would be a lie. "Near me"
   still asks for location on tap and tells the truth about what it can do today.
6. **Cart does not merge after sign-in**, because there is no server cart yet (the demo cart is
   localStorage). The seam is `repositories.cart`; merging is a one-function change when the account
   API lands.
7. **Make an offer** opens the sign-in sheet correctly, but the offer composer does not exist — after
   sign-in the customer lands on the used listings with a toast explaining that offers are written in
   the listing conversation (detail milestone).
8. **Chat, call, book, rent, reserve, review and report** have no controls on the home page yet, so
   those intents are wired (`AuthIntentType`, `INTENT_PHRASE`, `useRequireAuth`) but unused there.
   They belong on listing detail, which is the next milestone.
9. **`/search` is functional but thin**: six kinds, one at a time, no relevance explanation, no
   "did you mean". It exists so no search link 404s.
10. Home is **server-rendered per request** because it reads `searchParams`. That guarantees the HTML
    matches the URL. If the tab bar ever needs to feel instantaneous, move `?tab=` to a client-only
    shallow write and keep the curated feed in a statically rendered shell.

---

## 5. Hero images to supply

Drop these into `apps/web/public/images/hero/`. Nothing else has to change: the page checks for each
file at request time and swaps the placeholder for `next/image` automatically (slide 1 is prioritised,
the rest lazy, next slide preloaded).

| File | Slide | Direction |
| --- | --- | --- |
| `professionals.jpg` | Trusted hands | An electrician or plumber at work in a Nigerian home. Hands, tools, a real room. |
| `used-items.jpg` | Sell what you don't need | A phone and a laptop on a table, ready for a photo listing. Daylight, no studio gloss. |
| `rentals.jpg` | Rent the gear | Someone holding a cinema camera or a light stand on a set. |
| `spaces.jpg` | Find a space | A bright empty event hall or studio, set up but not in use. |
| `stores.jpg` | Shop the vendors | A perfume, fashion or electronics vendor arranging stock in their shop. |
| `pay.jpg` | Data, airtime and light | A hand topping up airtime, or a meter top-up. Close, unposed. |

Specs for each: **1600 × 1200 (4:3)**, JPEG quality ~80, under 250 KB, sRGB, no text or logos in the
image. Composition should leave the left third calm — the desktop layout crops from the right and the
phone layout is 4:3 on top. Faces are welcome but never the only subject: the point is the work.

Until they land, the placeholders are intentional design, not a fallback: beige panel, the slide's
icon in a white disc, the filename in a caption, and a line that says the photography is not in the
repository yet.
