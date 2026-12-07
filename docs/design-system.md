# Proximart design system

Calm, premium, local, trustworthy. This document is the written half of the system; `/design` is the
living half. Both are generated from the same tokens in
[`packages/ui/src/styles/tokens.css`](../packages/ui/src/styles/tokens.css), and the contrast ratios
below are measured with the same function the page uses (`apps/web/src/lib/contrast.ts`).

The test for every screen: _would someone in Calabar trust this with their mother's leaky roof, and
would a Lagos designer believe it came from a product team rather than a template?_ If either answer
is no, it is not finished.

---

## 1. Colour

Every colour is a token. Components reference utilities (`bg-brand`, `text-ink-muted`), never hex.

### Brand

| Token                           | Hex       | Role                                                      |
| ------------------------------- | --------- | --------------------------------------------------------- |
| `--color-teal-600` / `brand`    | `#0E4937` | Primary. Structure, headers, primary buttons, links       |
| `--color-teal-500`              | `#2A7A62` | Primary hover                                             |
| `--color-teal-100`              | `#D6E9DF` | Soft dividers inside brand surfaces                       |
| `--color-teal-50`               | `#EEF6F2` | Brand-tinted surface (chips, secondary buttons)           |
| `--color-lime-500` / `accent-2` | `#72BF00` | Energy: highlights, badges, focus halo, the one hero word |
| `--color-lime-200`              | `#C6ED92` | Lime surfaces where text must stay ink                    |
| `--color-lime-50`               | `#F2FBE4` | Subtle lime wash                                          |
| `--color-orange-500` / `accent` | `#FF5D00` | Signals only: deals, cart badge, one hero word            |
| `--color-orange-700`            | `#B03D00` | Orange text on white (the only accessible orange text)    |
| `--color-beige-200`             | `#FBE9D1` | Warm editorial surface, demo badges, offers               |
| `--color-beige-300`             | `#F5D5AB` | Beige border / secondary accent                           |

### Surface and text

| Token                        | Hex       | Role                                                            |
| ---------------------------- | --------- | --------------------------------------------------------------- |
| `--bg` / `canvas`            | `#F7F8F6` | Page background                                                 |
| `--surface`                  | `#FFFFFF` | Cards, sheets, inputs                                           |
| `--surface-muted`            | `#F1F3EF` | Inset panels, disabled surfaces, skeletons                      |
| `--border` / `line`          | `#E3E7E2` | Decorative borders and dividers only                            |
| `--color-line-strong`        | `#6E7A73` | Interactive borders (inputs, outline buttons) — 4.47:1 on white |
| `--text` / `ink`             | `#101A14` | Body and headings                                               |
| `--text-muted` / `ink-muted` | `#5E6862` | Secondary text — 5.78:1 on white, 5.43:1 on canvas              |

### Status

| Token   | Solid     | Soft      | Ink on soft |
| ------- | --------- | --------- | ----------- |
| success | `#0F7B4F` | `#E6F5EC` | `#0A5A39`   |
| warning | `#A45B00` | `#FDF3E2` | `#7A4300`   |
| danger  | `#B42318` | `#FDECEB` | `#8A1A12`   |
| info    | `#1A4FB4` | `#EAF0FD` | `#143D8A`   |

---

## 2. Measured contrast (WCAG 2.2)

| Pair                        | Ratio       | Requirement       | Verdict                                     |
| --------------------------- | ----------- | ----------------- | ------------------------------------------- |
| ink on canvas               | **16.71:1** | 4.5 (body)        | AAA                                         |
| ink on surface              | **17.80:1** | 4.5               | AAA                                         |
| ink-muted on surface        | **5.78:1**  | 4.5               | AA                                          |
| ink-muted on canvas         | **5.43:1**  | 4.5               | AA                                          |
| ink-muted on surface-muted  | **5.18:1**  | 4.5               | AA                                          |
| white on brand              | **10.36:1** | 4.5               | AAA                                         |
| white on teal-500           | **5.17:1**  | 4.5               | AA                                          |
| brand on teal-50            | **9.42:1**  | 4.5               | AAA                                         |
| ink on beige                | **14.98:1** | 4.5               | AAA                                         |
| ink on lime-500             | **7.77:1**  | 4.5               | AAA                                         |
| ink on lime-200             | **13.50:1** | 4.5               | AAA                                         |
| **white on lime-500**       | **2.29:1**  | 4.5               | **FAIL — never**                            |
| ink on orange-500           | **5.78:1**  | 4.5               | AA (buttons, badges)                        |
| white on orange-500         | 3.08:1      | 4.5               | large text only; the orange button uses ink |
| orange-700 on surface       | **5.98:1**  | 4.5               | AA (orange text, when unavoidable)          |
| success on surface          | **5.29:1**  | 4.5               | AA                                          |
| success-ink on success-soft | **7.35:1**  | 4.5               | AAA                                         |
| warning on surface          | **5.15:1**  | 4.5               | AA                                          |
| warning-ink on warning-soft | **7.26:1**  | 4.5               | AAA                                         |
| danger on surface           | **6.57:1**  | 4.5               | AAA                                         |
| danger-ink on danger-soft   | **8.21:1**  | 4.5               | AAA                                         |
| info on surface             | **7.44:1**  | 4.5               | AAA                                         |
| info-ink on info-soft       | **8.90:1**  | 4.5               | AAA                                         |
| line-strong vs surface      | **4.47:1**  | 3.0 (UI boundary) | Pass                                        |

**Rules that follow from the table**

- Lime is a surface and a halo, never text on white (2.29:1) and never a thin icon on white.
- Orange is a signal, not a colour scheme: deals, cart badge, one highlighted word in the hero. Body
  text is never orange on white; the accessible orange for text is `orange-700`.
- Buttons on orange use ink text; white-on-orange survives only at large sizes and is avoided.
- `line` (`#E3E7E2`) is decorative. Anything interactive uses `line-strong` to clear WCAG 1.4.11.

### Focus ring

One 2px teal line with a 2px offset — nothing else:

```css
outline: 2px solid var(--focus-ring-line); /* teal-600, 10.36:1 on white */
outline-offset: 2px;
```

The brief asked for `brand-lime` at 60%; measured, that ring is **1.52:1** on white, below the 3:1
that 1.4.11 requires on its own. For a while it shipped as a 6px lime halo behind the teal line, which
cleared contrast but read as a green glow on every focused control — especially search fields, where
it wrapped the pill in two bright arcs. The halo is gone; the teal line does the work and the
control stays the loudest thing on screen. `focus-ring` and `focus-ring-inverse` are the only
approved utilities, and both are outline-only.

---

## 3. Typography

Inter for everything, self-hosted via `next/font/local` from `apps/web/src/fonts/`. Display sizes are
the same family set semibold and tight — the editorial register the public site is built on.
Bricolage Grotesque is no longer loaded (the file stays in `fonts/` with its licence).

| Token          | Size                 | Line height | Tracking | Use                              |
| -------------- | -------------------- | ----------- | -------- | -------------------------------- |
| `text-hero`    | `clamp(40px → 88px)` | 1.0         | −0.045em | Home hero headline only          |
| `text-display` | `clamp(36px → 56px)` | 1.04        | −0.04em  | Footer line, auth panel, finish  |
| `text-h1`      | `clamp(28 → 40px)`   | 1.08        | −0.035em | Page title, auth step on a page  |
| `text-h2`      | `clamp(24 → 32px)`   | 1.15        | −0.03em  | Section title                    |
| `text-h3`      | 24px                 | 1.25        | −0.022em | Card group title                 |
| `text-title`   | 20px                 | 1.4         | −0.015em | Card title, sheet title          |
| `text-body-lg` | 18px                 | 1.56        | 0        | Lead paragraph                   |
| `text-body`    | 16px                 | 1.5         | 0        | Default                          |
| `text-body-sm` | 14px                 | 1.43        | 0        | Secondary                        |
| `text-caption` | 12px                 | 1.33        | 0        | Metadata, labels                 |

`cn()` (both copies) registers this scale with tailwind-merge. Without that, `text-caption` reads as
a colour and is silently dropped whenever a `text-ink` follows it — the bug that once made every pill
body-sized and every small primary button dark-on-teal.

Rules: never below 12px. Body copy is 16px on phones (iOS zoom). Prices and any number that changes
use `.tabular`. Headings are weight 600 and tracked tight; do not tighten body text.

### Editorial furniture (public site)

- `.pm-eyebrow` — 12px, uppercase, `0.14em` tracking, usually with a 6px lime dot. Sits above a heading.
- `.pm-grid-lines` / `.pm-grid-lines-inverse` — a faded 64px hairline grid behind the hero and on teal
  panels. Decorative only, always `aria-hidden`.
- `.pm-section` — one vertical rhythm for public sections (48px → 80px).
- Numbered indexes (`01`, `02`…) in `tabular` muted ink, divided by 1px `line` hairlines, replace icon
  bubbles and illustrations on the marketing surfaces.
- One deep-teal (`bg-brand`) band per page at most; text on it is white (10.36:1) or white at 72% (6.4:1).
- Buttons and primary links are pill-shaped (`rounded-full`); inputs and cards keep their radii.

---

## 4. Spacing, radius, elevation

- **Spacing** is the 4px grid: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96.
- **Radius**: `sm` 8 · `md` 12 · `lg` 16 · `xl` 24 · `2xl` 32 · `full`. Cards are `lg`; buttons `md`
  (sm size uses `sm`); inputs `md`; sheets `xl` on the leading corners.
- **Shadows — exactly three**, plus none:
  - `--shadow-sm`: `0 1px 2px rgb(16 26 20 / .04), 0 1px 3px rgb(16 26 20 / .06)`
  - `--shadow-md`: `0 4px 8px -2px rgb(16 26 20 / .06), 0 12px 24px -6px rgb(16 26 20 / .1)`
  - `--shadow-lg`: `0 24px 48px -16px rgb(16 26 20 / .24), 0 2px 6px rgb(16 26 20 / .06)` — only for
    things that float over content: the hero search pill, the map card, a hovered listing card, the
    sticky booking card.
  - No glassmorphism. No gradients except the single radial `--hero-glow` behind the hero image.

---

## 5. Motion

| Token             | Value                          | Use                               |
| ----------------- | ------------------------------ | --------------------------------- |
| `--duration-fast` | 150ms                          | hover, press, focus               |
| `--duration-base` | 240ms                          | enter, expand, tabs               |
| `--duration-slow` | 450ms                          | sheets, drawers, page transitions |
| `--ease-out`      | `cubic-bezier(.22, 1, .36, 1)` | anything arriving                 |
| `--ease-in-out`   | `cubic-bezier(.65, 0, .35, 1)` | anything moving within the page   |

Rules: animate `transform` and `opacity` only. Reduced motion is handled in one place —
`useReducedMotion()` in `packages/ui/src/lib/use-reduced-motion.ts` — with a global CSS net as backup.
Never animate layout properties on a list.

---

## 6. Components

Every primitive lives in `packages/ui`, forwards refs, accepts `className`, and is keyboard operable.
Every interactive target is at least 44×44 (small buttons use a 44px hit area even when they look
smaller). The eight states — default, hover, pressed, focus-visible, loading, disabled, error,
selected — are rendered on `/design`; a component without them is not done.

| Group     | Components                                                                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Actions   | Button (6 variants × 3 sizes), IconButton (aria-label required)                                                                                  |
| Inputs    | Input, Textarea, Select, Combobox, DatePicker, TimePicker, Calendar, Checkbox, Radio, Switch, OTPInput, PhoneInput, PasswordInput, SearchInput   |
| Selection | Chip, FilterChip, Tabs (Motion `layoutId` indicator), SegmentedControl                                                                           |
| Signals   | Badge, DemoBadge, VerificationBadge (6 levels), VerificationSummary, IntegrityScore (ring + breakdown sheet), RatingStars, RatingInput, PriceTag |
| Identity  | Avatar, AvatarGroup                                                                                                                              |
| Structure | Card (+ Header/Title/Body/Footer), Divider, Kbd, Breadcrumbs, Pagination, Stepper, ProgressBar, Skeleton                                         |
| Listings  | ProfessionalCard, ProductCard, RentalCard, SpaceCard, PlaceCard, StoreCard + matching skeletons, InfiniteList (TanStack Virtual), Carousel       |
| Feedback  | EmptyState, ErrorState, OfflineBanner, Toast (Sonner), Tooltip                                                                                   |
| Overlays  | Dialog, Sheet (bottom on phone, side on desktop, swipe to dismiss), Drawer, Popover, DropdownMenu                                                |

### Listing cards

One shell for every listing: `rounded-2xl` white card, `p-2` inset, 1px `ring-line`, the picture inset
at `rounded-xl`. Status goes on the picture as caption-sized white pills (badge top-left, save top-right,
availability bottom-left) so it never sits on the name. Under the picture: name, one muted line,
hairline-divided facts, then a footer — price on the left, one pill action on the right ("View profile",
"Add to cart", "Make an offer"). Grids are 1 / 2 / 3 columns (`LISTING_GRID`); sections show multiples
of three.

### Landing hero (`components/hero`)

- **Scenes** (`landing-scenes.ts`) — six: professionals, used, rentals, spaces, stores, Pay. Each has a
  headline, inline picture pill, description, two search fields that map to real filters, and a
  destination. They rotate every 7s and stop on hover, focus, typing, a hidden tab, a pin click, the
  pause button and reduced motion. All scenes share one grid cell, so rotation never moves anything.
- **Search pill** (`hero-search.tsx`) — Location + two scene fields; the third hides below 640px. The
  black button slides a full-width input over the fields (clip-path from the right); typed text goes
  to `/search`, an empty field to the filtered listing.
- **Map** (`hero-map.tsx`) — ten pins from the live feature hooks for the current scene and city, on
  an illustrative street map. The card opens above or below its pin inside a stage that starts under
  the search bar, so it can never cover the headline. Pins 7–10 hide below 640px.

### Imagery

Every photographic slot is a local JPEG in `public/images/photos/` — 1,200 px max, quality 82, served
through a plain `<img>` with `object-cover` and a "No photo yet" fallback if a file is missing.
`data/mock/media.ts` still owns the choice: one function per family (`shopArt`, `storeArt`,
`rentalArt`, `spaceArt`, `placeArt`, `workArt`, `platePhoto`) plus a portrait picker, so moving to
licensed photography is a change to one file — or to none, if filenames match.

**These are AI-generated demo photographs, not licensed stock.** They exist so screens can be judged
with faces and objects in them, and by definition they are not pictures of real Proximart users,
shops or venues. A production build must replace them with licensed photography of Nigerian people
and places, and must never present a synthetic face as a real professional. Sixteen `plate-*`
evidence slots share five job photographs, and `supermarket` borrows the grocery-aisle picture.

`maps/` stays illustrative — grayscale street maps of Calabar and Uyo, labelled "not to scale" — and
`packages/ui` keeps its line illustrations for empty states and trust copy, which are diagrams, not
photography.

### Pickers are ours, never the browser's

`<select>`, `input[type=date]`, `input[type=time]`, `month` and `week` are lint errors in this repo
(`no-restricted-syntax` in `apps/web/eslint.config.mjs`). The browser's widgets cannot carry the brand,
they order dates month-first in some locales, they ignore the 44px target, and their popups are
un-styleable. The replacements:

- **`Select`** — Radix listbox. Portals out of scroll containers, type-ahead, arrow keys, 320px max.
- **`Combobox`** — filterable Select for long lists (areas, banks, categories).
- **`DatePicker`** — a button + popover `Calendar`. Value is always `YYYY-MM-DD`; the label is
  `Sun, 6 Dec 2026`. `min`/`max` disable days (struck through, not hidden), Today is one tap away, and
  the grid is always six weeks so the panel never changes height between months.
- **`TimePicker`** — a 12-hour grid (00:00–23:30 at 15/30/60-minute steps) over a 24-hour value. A saved
  time that is off the grid (08:10) is inserted rather than silently dropped.
- **`DateRangePicker`** — the 14-day strip on listing pages, with booked nights disabled.

Calendar keys: arrows move a day/week, `PageUp`/`PageDown` change month, `Enter` selects. Only the
focused day is tabbable, so a 42-cell month is one tab stop, not forty-two.

### Search, and its palette

A search field is a place to type, not a box: `surface-muted`, no border, `rounded-xl`. On focus it
lifts to white and gains one soft teal edge — no lime, no glow.

The palette (`SearchCommand`) opens from the **left edge**, not the middle: the panel slides in from
off-screen left (340ms, `cubic-bezier(.22,1,.36,1)`) and closes the same way (180ms). It is 560px wide
on laptops, `rounded-r-[28px]`, full-screen on phones, and a 25% ink scrim with a 3px blur dims the
page it is searching. Radix keeps focus trapped and `Esc` working; the reduced-motion net in
`tokens.css` collapses the animation.

### Verification badges

Six levels, in the order they are shown: `identity`, `business`, `category`, `field`, `payout`,
`phone`. The copy is imported from `verificationCopy` in `packages/shared` — no screen may reword it,
because the whole point is that a badge states exactly what was checked **and** that it is not a
quality guarantee.

### Integrity Score

0–100, four bands: `building` (0–39), `fair` (40–59), `strong` (60–79), `excellent` (80–100). The
ring uses the band colour; tapping opens a sheet with the six weighted components (verification,
completed jobs, review quality, resolution rate, responsiveness, tenure), each with a plain-language
explanation and the arithmetic that produced the score. Scores are never shown without a way to see
why.

**New provider.** The database leaves the score empty (`null`) until a provider has enough
history. `IntegrityScore score={null}` draws an empty grey ring with "New", is labelled "New
provider", and its sheet explains that a score appears after the first few jobs. In text, use
`formatIntegrityScore()` from `@proximart/shared` ("74/100" or "New provider"). Never print a null
score as 0 or fill in a stand-in number.

### Money display

`PriceTag` takes integer kobo. It prints
`Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 })` — e.g.
`4500000 → ₦45,000`. `from` prefixes a starting price, `unit` appends `/day` or `/night`, and a
`compareAtKobo` renders the struck-through price plus the discount percentage.

---

## 7. Layout and responsiveness

- Container: `pm-container` — max 1180px, 16px gutters on phones, 24px from `sm`.
- Breakpoints: phone `< 768`, tablet `768–1279`, desktop `≥ 1280`.
- Phone: bottom tab bar (`Home / Explore / Pay / Activity / Account`, Pay emphasised in the centre),
  top bar with city switcher, chat, bell and avatar.
- Tablet/desktop: 248px left rail, same top bar. The bottom bar disappears.
- Safe areas: `pm-safe-bottom` and the tab-bar height variables keep the bar off iOS home indicators.
- No horizontal scrolling at 360px, ever. Cards use `min-w-0` + truncation rather than overflowing.

---

## 8. Copy voice

Direct, warm, specific. Short sentences. Nigerian English spellings and references (Naira, Calabar,
Uyo, "light" for electricity). Never hype, never exclamation marks in system copy, never "Oops!".

- Errors say what happened, what it means for the person, and what to do next.
- Empty states invite an action, not an apology.
- Trust copy is precise: "We checked a government ID" beats "Fully verified".

---

## 9. Adding to the system

1. Add or reuse a token in `tokens.css`; never inline a colour.
2. Build the component in `packages/ui` with all eight states and a testable accessible name.
3. Render it on `/design` and screenshot it at 360px and 1280px.
4. Update this document (and the contrast table if you introduced a colour pair).
5. Run `pnpm typecheck && pnpm lint && pnpm test`.
