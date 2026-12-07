# Proximart PRD v2 (Web and PWA)

Dec 6, 2026 · Abraham Oyo-Ita

## 1. Product overview

Proximart is a web application, installable as a Progressive Web App (PWA), that helps people in Calabar and Uyo find trusted professionals, products, rentals, spaces, vendors and places near them. It also lets them buy airtime and data and pay bills. It launches with zero funding, so every technical choice in this PRD runs on free tiers or pay-per-use pricing until revenue arrives.

### 1.1 Product identity

| Item | Value |
| --- | --- |
| Product name | Proximart |
| Product type | Local services, marketplace, rentals, spaces, nearby discovery and bill payments platform |
| Delivery | Responsive web app and installable PWA for Android and iOS. Works in any modern browser on desktop too. |
| Launch cities | Calabar, Cross River State, Nigeria. Uyo, Akwa Ibom State, Nigeria. |
| Currency | Nigerian Naira (NGN), stored in kobo |
| Language | English. Copy written for Nigerian users. Pidgin support planned for a later release. |
| Funding | Zero. Bootstrapped. |
| Core promise | Find trusted services, products, and places near you. |

### 1.2 Vision

Become the trusted digital layer for discovering people, products, businesses, services and useful places in African cities.

### 1.3 Mission

Help people find reliable local professionals, products, rentals, spaces, vendors and places fast. Help credible providers build strong digital reputations. Give people a daily reason to open the app through payments, deals and local information.

### 1.4 Product areas

Proximart combines eight product areas in one account:

1. Professional services. Find, request quotes from, book and pay electricians, plumbers, carpenters, cleaners, tailors and more.
2. Marketplace. Buy new products from vendors and used items from individuals.
3. Vendor stores. Small businesses run a storefront for clothes, shoes, perfumes, bags, electronics and more.
4. Rentals. Rent cameras, speakers, generators, event equipment, tools and dresses.
5. Spaces. Find short-let apartments, event halls, shops, offices and co-working desks that are available now.
6. Nearby places. Find hotels, lounges, restaurants, pharmacies, hospitals, gyms and other useful places.
7. Proximart Pay. Buy airtime and data, pay electricity, cable TV and other bills.
8. Ask Proximart. An AI assistant that searches across all of the above using plain language.

A trust layer sits under every area. It includes verification, transaction-linked reviews, the Integrity Score and the Resolution Centre.

### 1.5 Product principles

1. Simplicity. Every major action takes as few steps as practical.
2. Trust. Users can see why a provider or seller looks trustworthy.
3. Transparency. Prices, fees, reviews, subscriptions and dispute outcomes are clear.
4. Privacy. Location and identity data stay protected.
5. Performance. The app works on average Nigerian mobile connections and low-cost Android phones.
6. Accessibility. The app works for a broad range of users, including screen reader users.
7. Mobile first. The app feels native on a phone and still works well on a laptop.
8. Frugality. No paid service enters the stack until revenue or a free tier limit forces it.
9. Daily value. The app gives users a reason to return every day, not only when they need a plumber.

### 1.6 What changed from PRD v1

| Area | PRD v1 | PRD v2 |
| --- | --- | --- |
| Platform | React Native and Expo mobile apps | Next.js web app and installable PWA |
| Local storage | SecureStore, SQLite, AsyncStorage | httpOnly cookies, IndexedDB through Dexie |
| Provider subscriptions | RevenueCat with Apple and Google billing | Paystack Subscriptions. No app store billing applies to the web. |
| Builds | EAS builds and OTA updates | Git-based deploys to Cloudflare. Instant updates on every deploy. |
| Device security | Root and jailbreak detection, screenshot blocking | Content Security Policy, Turnstile bot checks, rate limits, passkeys |
| Maps | Google Maps SDKs | MapLibre with free OpenStreetMap tiles. Google APIs only where needed. |
| Brand colours | Two conflicting palettes | One palette, decided in section 28 |
| New areas | None | Spaces, Proximart Pay (airtime, data, bills), growth features in section 19 |
| Funding | Not stated | Zero. Free-tier stack. |

### 1.7 Definition of done

A feature is done only when these are in place: UI, navigation, state, database, RLS, validation, server logic, loading state, error state, empty state, offline behaviour, security, analytics, notifications, tests and documentation. A screen that exists is not a finished feature. A mocked integration is not a finished integration.

## 2. Zero-funding operating model and technical stack

Proximart launches on a stack that costs ₦0 per month at launch volume. The first paid upgrades are planned in order, and each is triggered by a usage number, not by a date. Every external provider sits behind an internal interface so the team can swap it without touching product code.

### 2.1 Zero-funding rules

1. No paid service is added until a free tier limit is close to being reached or revenue covers it.
2. Every service must have a free tier that allows commercial use. Vercel Hobby fails this rule because its terms bar commercial use.
3. Pay-per-use services (SMS, AI, Google APIs) need a hard monthly budget cap and a kill switch through feature flags.
4. Any feature that costs money per use (SMS OTP, AI, voice calls, Google Places) starts behind a feature flag and a per-user rate limit.
5. Revenue features ship early. Proximart Pay commissions and transaction fees fund the first upgrades.
6. The team tracks free tier usage weekly on an internal admin page.

### 2.2 Architecture

Use a modular monolith. One Next.js web app, one Supabase project, and Supabase Edge Functions for privileged logic. No Kubernetes, no microservices, no second database, no self-hosted search cluster, no blockchain.

The rule for where logic lives:

1. Postgres holds data, RLS policies and state transitions. State changes such as booking or order status run through `security definer` Postgres functions that check permissions and valid transitions.
2. Supabase Edge Functions hold anything that needs a secret key or calls a third party. That covers Paystack, VTpass, Termii, Resend, LiveKit, the AI provider and Google APIs.
3. Next.js renders pages and calls Supabase. It holds no business rules and no secret keys beyond the public Supabase anon key.

### 2.3 Frontend stack

| Layer | Choice | Why | Cost |
| --- | --- | --- | --- |
| Framework | Next.js (App Router), TypeScript strict mode | Server rendering lets search engines index public profiles, products, stores, spaces and places. Visitor mode becomes a source of free traffic. | Free |
| Styling | Tailwind CSS with design tokens | One token file for colours, spacing, radius, type. No hardcoded values. | Free |
| Components | shadcn/ui on Radix primitives | Accessible dialogs, menus, sheets and focus handling. Code lives in the repo, no vendor lock-in. | Free |
| Server state | TanStack Query | Caching, pagination, retries, optimistic updates, request deduplication | Free |
| Local UI state | Zustand | Filters, onboarding step, modal state, UI preferences only. Never server data. | Free |
| Forms | React Hook Form and Zod | Shared Zod schemas in `packages/shared`, reused by Edge Functions | Free |
| Long lists | TanStack Virtual | Smooth scrolling on low-cost Android phones | Free |
| PWA and service worker | Serwist | App shell caching, offline pages, Web Push handling | Free |
| Offline storage | Dexie on IndexedDB | Drafts, chat outbox, cached categories and recent results | Free |
| Maps | MapLibre GL JS with OpenFreeMap or another free OpenStreetMap tile source | No per-load map fees | Free |
| Animation | Motion, with reduced-motion support | Restrained, purposeful transitions | Free |
| Icons | Lucide | One icon set, tree-shaken | Free |
| Font | Inter, self-hosted through `next/font`, two weights | One family keeps payload small | Free |
| Dates and money | `date-fns` with `Africa/Lagos` timezone, `Intl.NumberFormat('en-NG')` | Correct ₦ formatting and local times | Free |

### 2.4 Backend stack (Supabase)

| Service | Use in Proximart | Free plan allowance |
| --- | --- | --- |
| Postgres | All product data, PostGIS for distance, `pg_trgm` and full-text search for search | 500 MB database per project |
| Auth | Email, phone OTP, password, sessions, MFA, CAPTCHA with Turnstile | 50,000 monthly active users |
| Storage | Public images and private documents in separate buckets, signed URLs | 1 GB file storage |
| Realtime | Chat, booking status, order status, notification badges | 2 million messages per month |
| Edge Functions | Payments, webhooks, VTpass, SMS, push, AI, LiveKit tokens | 500,000 invocations per month |
| Cron and Queues (pgmq) | Reminders, webhook retries, Integrity Score recalculation, expiry jobs | Included |
| Vault | Secrets used inside Postgres functions | Included |

Source: [Supabase pricing](https://supabase.com/pricing). Recheck these numbers before each planning cycle.

Three free plan risks and their fixes:

1. Free projects pause after 7 days of inactivity. A live product with daily users will not pause. During development, a GitHub Actions cron job pings the project daily.
2. The free plan has no automatic backups. A GitHub Actions workflow runs `pg_dump` every night and stores an encrypted copy in Cloudflare R2 (10 GB free). The restore procedure is tested monthly.
3. 1 GB of storage fills up fast with photos. Every image is resized and converted to WebP in the browser before upload, with a target of 150 KB for listing photos and 40 KB for thumbnails. At 150 KB per photo, 1 GB holds about 6,500 photos. Public images move to Cloudflare R2 (10 GB free, no egress fees) before Supabase Storage reaches 80%.

### 2.5 Hosting

Host the Next.js app on Cloudflare Workers through the OpenNext adapter.

- The Workers Free plan allows 100,000 dynamic requests per day. Static assets are free and unlimited. [Source](https://developers.cloudflare.com/workers/platform/limits/)
- The free plan allows 10 ms of CPU time per invocation. Server-rendered pages must stay light. Public pages use static generation with revalidation where possible.
- If server rendering exceeds the CPU limit, Workers Paid costs about US$5 per month. This is the first planned paid upgrade.
- Cloudflare also provides free DNS, SSL, DDoS protection, Turnstile bot checks and R2 storage.

### 2.6 Third-party services

| Need | Provider | Free allowance or pricing | Notes |
| --- | --- | --- | --- |
| Payments | Paystack | No monthly fee. 1.5% + ₦100 per local transaction, ₦100 waived under ₦2,500, capped at ₦2,000. [Source](https://paystack.com/pricing) | Cards, bank transfer, USSD. Subaccounts for split settlements. |
| Airtime, data, bills | VTpass API | No monthly fee. Commission earned per transaction. | Behind a `BillsProvider` interface. Second provider added later for failover. |
| SMS OTP | Termii | Pay per SMS | Used only for OTP and critical security or payment messages. Email OTP and WhatsApp OTP offered first to save cost. |
| Email | Resend | Free tier with a daily send limit | Receipts, account security, weekly digest |
| Push notifications | Web Push with VAPID keys, sent from an Edge Function | Free | No third-party push service needed |
| Voice calls | LiveKit Cloud | Free tier with monthly participant minutes | Second release. Behind a feature flag. |
| AI | Provider abstraction. Start on a model with a free API tier, such as Google Gemini Flash, and fall back to OpenAI. | Free tier, then pay per token | Hard daily token budget. Behind a feature flag. |
| Place data | OpenStreetMap data plus Proximart-owned listings. Google Places only on demand. | Free, then Google's free monthly usage per SKU | Google terms limit how long Places content can be stored. Store only place IDs long term. |
| Geocoding | Nominatim or a self-managed geocoding cache, Google Geocoding as fallback | Free with fair use | Cache every result in Postgres |
| Analytics | PostHog Cloud | Free monthly event allowance | No personal data sent |
| Error monitoring | Sentry | Free developer plan | PII scrubbing on |
| Bot protection | Cloudflare Turnstile | Free | Sign-up, sign-in, listing creation, reviews, reports |
| CI/CD | GitHub Actions | Free minutes for private repos | Lint, type check, tests, migrations, nightly backup |

### 2.7 Repository layout

Use pnpm workspaces in one repository:

```
proximart/
  apps/
    web/                 Next.js app (customer, provider, vendor and admin areas)
  packages/
    shared/              Zod schemas, types generated from Supabase, constants
    ui/                  Design system components and tokens
  supabase/
    migrations/          SQL migrations, one change per file
    functions/           Edge Functions
      _shared/           Shared helpers: auth, validation, idempotency, logging
      payments/
      payment-webhook/
      refunds/
      subscriptions/
      bills/             VTpass purchase, requery, webhook
      ai-assistant/
      livekit-token/
      notifications/
      verification/
      moderation/
      integrity-score/
      dispute-actions/
      places/
    seed.sql             Cities, areas, categories, demo data labelled as demo
    tests/               pgTAP tests for RLS and database functions
  docs/                  Architecture, security, API, runbooks
  .env.example
```

### 2.8 Environments

| Environment | Database | Hosting | Purpose |
| --- | --- | --- | --- |
| Local | Supabase CLI in Docker | `next dev` | Daily development |
| Staging | Second free Supabase project | Cloudflare preview deployment | Testing with Paystack and VTpass sandbox keys |
| Production | Main free Supabase project | Cloudflare Workers | Live users, live keys |

The free plan allows 2 active projects, which covers staging and production. Environment values are validated with Zod at startup. Public values use the `NEXT_PUBLIC_` prefix. Secret values live only in Supabase Edge Function secrets and GitHub Actions secrets.

### 2.9 Upgrade triggers

| Trigger | Upgrade | Approximate cost |
| --- | --- | --- |
| SSR pages hit the 10 ms CPU limit or traffic passes 80,000 requests per day | Cloudflare Workers Paid | US$5 per month |
| Database passes 400 MB, or the product needs daily backups and no pause risk | Supabase Pro | US$25 per month |
| Storage passes 800 MB | Move public images to Cloudflare R2 | Free up to 10 GB |
| SMS spend passes ₦20,000 per month | Shift more users to WhatsApp or email OTP | Saves cost |
| AI usage passes the free tier | Paid tokens with a daily budget cap | Pay per use |

Fund these upgrades from Proximart Pay commissions and transaction fees (section 16).

## 3. Users, roles and permissions

One Proximart account can hold several roles at once. A person can hire a plumber in the morning, sell a used phone at noon and rent out a generator at night with the same login. The server enforces every permission through RLS and database functions. The client hides buttons for convenience only.

### 3.1 Target user groups

| Group | Who they are | Examples | What they want |
| --- | --- | --- | --- |
| Customers | Residents, students, workers, visitors in Calabar and Uyo | UNICAL and UNIUYO students, civil servants, NYSC members, families, visitors for Carnival Calabar | Find reliable help fast, fair prices, safe payments, cheap data and airtime |
| Professionals | Skilled workers and artisans | Electricians, plumbers, carpenters, AC technicians, cleaners, painters, mechanics, phone and laptop repairers, tailors, barbers, hairdressers, makeup artists, photographers, caterers, tutors, movers | Steady jobs, a reputation that travels, fewer wasted trips |
| Vendors | Small businesses with stock | Perfume, clothing, shoe, bag, jewellery, beauty, electronics, phone accessory and household sellers | A storefront, orders, payments, repeat buyers |
| Used item sellers | Individuals or small dealers | Students leaving school, people upgrading phones or furniture | Sell fast and safely |
| Rental owners | People or businesses with equipment | Camera, speaker, generator, canopy, chair, dress and tool owners | Bookings, deposits, protection from damage |
| Space owners | Landlords, agents, hotels, venue owners | Short-let hosts, event hall owners, shop and office landlords, co-working spaces | Fill empty dates and vacant units |
| Local businesses | Fixed places people visit | Hotels, lounges, restaurants, pharmacies, hospitals, schools, gyms, salons, supermarkets, event centres | Be found, show opening hours, get calls and visits |
| Proximart agents | Trusted people who help others onboard and pay bills | Shop owners, POS operators, community leaders | Earn commission for onboarding and Proximart Pay sales |

### 3.2 Role list

Marketplace roles, chosen by the user:

1. Customer. Every account has this role by default.
2. Professional
3. Vendor
4. Seller (used items)
5. Rental Owner
6. Space Owner
7. Business Owner (claimed place)
8. Agent. Requires approval.

Staff roles, granted only by a Super Administrator, with every grant written to the audit log:

1. Support Officer
2. Verification Officer
3. Moderator
4. Finance Officer
5. Resolution Officer
6. City Manager (scoped to Calabar or Uyo)
7. Administrator
8. Super Administrator

### 3.3 Staff permission matrix

| Capability | Support | Verification | Moderator | Finance | Resolution | City Manager | Admin | Super Admin |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| View user profile basics | Yes | Yes | Yes | Yes | Yes | Own city | Yes | Yes |
| View identity documents | No | Yes, with case | No | No | With dispute | No | With reason | With reason |
| Approve verification | No | Yes | No | No | No | No | Yes | Yes |
| Remove listings or reviews | No | No | Yes | No | Via decision | Own city | Yes | Yes |
| View payments | Read status only | No | No | Yes | Linked case only | Own city totals | Yes | Yes |
| Issue refunds | No | No | No | Yes | Recommend only | No | No | Yes |
| Read private chats | Ticket reason and audit entry | No | Reported messages only | No | Dispute reason and audit entry | No | With reason | With reason |
| Change Integrity Score | No | No | No | No | Through a score event only | No | No | Through a score event only |
| Suspend accounts | No | No | Temporary | No | Temporary | Temporary | Yes | Yes |
| Permanent ban | No | No | No | No | No | No | Recommend | Yes, after human review |
| Edit cities, areas, categories | No | No | No | No | No | Own city | Yes | Yes |
| Manage feature flags | No | No | No | No | No | No | Yes | Yes |
| Grant staff roles | No | No | No | No | No | No | No | Yes |

### 3.4 Role rules

1. Users add marketplace roles from Account, then Roles. Each role starts its own short onboarding.
2. A role can be paused. Paused providers stop receiving leads and hide their listings.
3. Roles live in a `user_roles` table that users cannot write to directly. A database function adds a role after validation.
4. Staff roles require MFA on the account.
5. Staff sessions expire after 12 hours.
6. Every staff action that reads private data or changes a record writes an audit log entry with the reason.

## 4. Information architecture and navigation

Proximart uses five primary destinations: Home, Explore, Pay, Activity and Account. Chat opens from a header icon with an unread badge. Role tools such as the provider dashboard sit inside Account and inside Activity, so the tab bar never grows.

### 4.1 Primary navigation

| Destination | Phone | Tablet and desktop | Holds |
| --- | --- | --- | --- |
| Home | Bottom tab 1 | Left rail item 1 | Search, Ask Proximart, quick actions, feed, deals, upcoming bookings |
| Explore | Bottom tab 2 | Left rail item 2 | Professionals, Marketplace, Rentals, Spaces, Places, Map view |
| Pay | Bottom tab 3, centre | Left rail item 3 | Airtime, data, electricity, cable TV, other bills, history, saved beneficiaries |
| Activity | Bottom tab 4 | Left rail item 4 | Requests, quotes, bookings, orders, rentals, space bookings, disputes |
| Account | Bottom tab 5 | Left rail item 5 | Profile, roles, dashboards, saved, wallet history, subscription, settings, support |

The header on every screen holds the city and area selector, the chat icon with an unread count, the notification bell with an unread count, and the avatar. On desktop, the content area is capped at 1,200 px and listing grids show 3 to 4 columns.

Pay takes the centre tab because airtime and data drive daily visits. Users who never need a plumber still top up their phones every few days.

### 4.2 Route map

Routes use Next.js App Router route groups. Public routes render on the server for search engines. Signed-in routes render on the client after the session loads.

```
app/
  layout.tsx
  manifest.ts                     PWA manifest
  sw.ts                           Serwist service worker entry

  (public)/                       Server-rendered, indexable
    page.tsx                      Landing and Home for visitors
    [city]/                       /calabar, /uyo
      page.tsx
      professionals/[category]/   /calabar/professionals/electricians
      marketplace/[category]/
      rentals/[category]/
      spaces/[category]/
      places/[category]/
    p/[slug]/                     Professional profile
    s/[slug]/                     Vendor store
    item/[id]/                    Product or used item
    rent/[id]/                    Rental item
    space/[id]/                   Space listing
    place/[id]/                   Place details
    help/                         Help Centre articles
    legal/terms, legal/privacy

  (auth)/
    sign-in/  sign-up/  verify/  forgot-password/  reset-password/
    choose-roles/

  (onboarding)/
    customer/ professional/ vendor/ seller/ rental-owner/ space-owner/ business/ agent/

  (app)/                          Requires session
    home/
    explore/ (map, filters, results)
    pay/
      airtime/ data/ electricity/ cable-tv/ education/ history/ beneficiaries/ scheduled/
    activity/
      requests/[id]/ quotes/[id]/ bookings/[id]/ orders/[id]/ rentals/[id]/ spaces/[id]/ disputes/[id]/
    chat/
      [conversationId]/
      call/[callId]/
    notifications/
    ask/                          Ask Proximart (AI)
    account/
      profile/ roles/ verification/ saved/ reviews/ payments/ payouts/ subscription/
      referrals/ rewards/ notifications/ privacy/ security/ support/ delete/
    pro/                          Professional tools
      dashboard/ services/ leads/ quotes/ bookings/ portfolio/ availability/ analytics/
    store/                        Vendor and seller tools
      dashboard/ products/ inventory/ orders/ promotions/ analytics/
    rentals-manage/  spaces-manage/  business-manage/  agent/

  (admin)/                        Staff only, MFA required
    admin/
      dashboard/ users/ verification/ listings/ bookings/ orders/ rentals/ spaces/
      payments/ refunds/ bills/ reviews/ disputes/ reports/ support/ places/
      categories/ cities/ subscriptions/ integrity/ promotions/ feature-flags/ audit-logs/
```

### 4.3 URL rules

1. Every shareable thing has a clean, readable URL. Example: `proximart.ng/calabar/professionals/plumbers`.
2. Professional and store slugs are unique and editable once every 30 days.
3. Public pages carry Open Graph tags so links show a preview on WhatsApp, X and Facebook.
4. Every route validates its parameters with Zod. An invalid ID shows a not-found page, never a crash.
5. Private routes redirect visitors to sign-in and return them to the same page after sign-in.
6. Public pages for Calabar and Uyo categories target local search terms such as "electrician in Calabar" and "short let in Uyo". This is the main free acquisition channel.

### 4.4 Screen layout rules

1. Mobile layouts start at 360 px wide.
2. Primary actions sit in the bottom third of the screen on phones.
3. Sheets slide up from the bottom on phones and open as dialogs on desktop.
4. Touch targets are at least 44 by 44 px.
5. No screen is a wide desktop table squeezed onto a phone. Admin tables collapse into cards below 768 px.

## 5. Visitor mode, sign-up, onboarding and PWA install

A visitor can browse and search without an account. Sign-up asks for four things: first name, phone or email, city and area. Every other field is asked only when a feature needs it.

### 5.1 Visitor mode

Visitors can:

- Browse categories, professionals, products, stores, rentals, spaces and places
- Search and filter
- View public profiles, listings and reviews
- See airtime and data prices
- Share links

Visitors must sign in to:

- Message or call
- Request a quote or book
- Order, rent or reserve a space
- Buy airtime, data or pay a bill
- Save items
- Review or report
- Create any listing

When a visitor taps a gated action, a bottom sheet explains why sign-in is needed and returns them to the same action after sign-in.

### 5.2 Sign-up and sign-in

Supported methods:

| Method | Use | Cost |
| --- | --- | --- |
| Email and password | Default for sign-up | Free |
| Email magic link or OTP | Passwordless sign-in | Free |
| Google sign-in | One-tap sign-in on Android | Free |
| Phone number with OTP | Phone verification, required before transacting | Pay per SMS through Termii. WhatsApp OTP offered first where available. |
| Passkeys (WebAuthn) | Fast sign-in and re-authentication for payments | Free |

Required fields at sign-up: first name, phone number or email, city (Calabar or Uyo, loaded from the `cities` table), and area (loaded from the `areas` table).

Phone verification is required before the first payment, booking, order, listing or Proximart Pay purchase. This keeps SMS cost low because browsers who never transact never receive an OTP.

### 5.3 Session management

1. Sessions use Supabase Auth with `@supabase/ssr`. Tokens live in httpOnly, Secure, SameSite=Lax cookies.
2. Access tokens refresh automatically.
3. Users see all active sessions with device, browser, city and last active time.
4. Users can sign out the current device or all devices.
5. Password change and phone change sign out all other sessions and trigger a security alert.
6. Sensitive actions require recent authentication within 10 minutes: changing payout bank account, changing phone, deleting the account, Proximart Pay purchases above ₦50,000. Re-authentication uses a passkey or OTP.
7. Failed sign-in attempts are rate limited. Five failures in 15 minutes trigger a Turnstile challenge. Ten failures lock sign-in for 30 minutes and send a security alert.

### 5.4 Location

1. The app never asks for location on first load.
2. The user picks a city and area at sign-up. This works with no location permission.
3. "Use my location" appears on Explore and Map. The browser prompt shows only after the user taps it, with a short reason: "We use your location to show what is close to you. We never show your exact location to others."
4. If permission is denied or GPS is off, the app falls back to the saved area centroid.
5. Coordinates are validated server-side. Points outside Nigeria's bounding box are rejected.

### 5.5 Role selection

After sign-up the user sees: "How would you like to use Proximart?" Options, multi-select:

- Find services and products
- Offer my services
- Sell products
- Sell used items
- Rent out items
- List a space
- List my business

Users can skip and add roles later.

### 5.6 Role onboarding flows

Each flow saves progress after every step. Users can leave and resume later.

**Professional, 10 steps:**

1. What service do you offer? (search categories)
2. Pick up to 3 categories
3. Describe your services, with a name, description, starting price and pricing type for each (fixed, per hour, per day, after inspection)
4. Choose your base area
5. Set your service radius (2 km to 30 km)
6. Set availability by day and time
7. Upload portfolio photos (up to 12 on Free)
8. Verify your phone, then optionally your identity
9. Add payout bank account (resolved through Paystack)
10. Preview and publish profile

**Vendor, 7 steps:** store name and slug, category, logo and cover, area and opening hours, delivery and pickup options, first product, payout account.

**Seller (used items), 3 steps:** verify phone, choose area, post first item.

**Rental owner, 5 steps:** item details, pricing per hour, day and week, deposit and damage rules, availability, payout account.

**Space owner, 6 steps:** space type, location and photos, capacity and amenities, pricing and minimum stay, availability calendar, house rules and payout account.

**Business owner:** search for the place, claim it, upload ownership evidence (section 12).

**Agent:** apply with ID and location, approval by a City Manager, short training checklist.

### 5.7 PWA install

1. The app ships a web manifest with name, short name, icons (192, 512, maskable), theme colour, background colour, `display: standalone` and start URL `/home`.
2. On Android Chrome, the app shows its own install banner after the user's second visit or first completed action, using the `beforeinstallprompt` event.
3. On iOS Safari, no automatic prompt exists. The app shows a one-time sheet with three steps: tap Share, tap Add to Home Screen, tap Add. It shows only on iOS Safari and only after the user has done something useful.
4. Web Push on iOS works only after the app is added to the Home Screen (iOS 16.4 and later). The notification settings screen explains this to iOS users.
5. Install is never required. Every feature works in the browser tab.
6. The app tracks install rate as a core metric.

## 6. Home screen and daily engagement loop

Home answers one question each visit: what does this person need today? It puts Pay shortcuts, search and the user's active activity above the fold, then a feed of nearby, relevant content. Daily habits come from Proximart Pay, deals, the local feed, streak rewards and timely reminders.

### 6.1 Home layout, top to bottom

1. **Header.** Greeting with first name ("Good morning, Ada"), city and area selector, chat icon, notification bell, avatar.
2. **Search bar.** Placeholder: "What do you need today?" Natural language accepted. A sparkle icon opens Ask Proximart. Rotating examples: "Electrician near me", "Perfume vendor", "Laptop for sale", "Camera for rent", "Short let in Uyo", "Pharmacy open now".
3. **Pay row.** Four round shortcuts: Airtime, Data, Electricity, TV. One tap opens the purchase sheet with the last-used number prefilled.
4. **Active strip.** Only shows when something is live: a booking today, a quote waiting, an order out for delivery, a rental due back, a dispute needing a reply. Each card has one action.
5. **Discovery carousel.** Four slides, swipe only, no auto-scroll when reduced motion is on, 6 seconds per slide otherwise:
   - Professionals. "Find trusted professionals near you." Button: Find a Professional.
   - Marketplace. "Buy and sell around your city." Button: Explore Marketplace.
   - Rentals and Spaces. "Rent what you need, book where you need." Button: Find Rentals.
   - Nearby. "Discover useful places nearby." Button: Explore Nearby.
6. **Quick categories.** A grid of 8 admin-managed shortcuts. Defaults: Electrician, Plumber, Cleaning, Carpenter, Beauty, Fashion, Electronics, Short lets.
7. **Today in your area.** Deals and flash offers from verified vendors within the user's area (section 19).
8. **Recommended professionals.** Ranked by relevance, Integrity Score, distance and availability. Includes at least one "New Provider" slot.
9. **Products near you.** New and used items, sorted by distance and freshness.
10. **Available spaces.** Short lets and event halls with open dates this week.
11. **Nearby places.** Open now, closest first.
12. **Recently viewed.**
13. **Community board.** Latest local posts: lost and found, area alerts, events (section 19).

Rules: sections with no relevant content are hidden, never shown empty. The first screen loads with cached data and skeletons, then refreshes. Visitors see the same layout without the Active strip and with sign-in prompts on Pay.

### 6.2 The daily engagement loop

Proximart grows if users open it often. Most people need a plumber a few times a year, but they buy data every few days. The plan uses frequent, low-value actions to keep the app installed and top of mind, so that Proximart is the first place they look when the big need comes.

| Habit | Frequency | Feature | Hook |
| --- | --- | --- | --- |
| Buy airtime or data | Every 2 to 7 days | Proximart Pay | Fast checkout, saved numbers, cashback points |
| Pay electricity | Every 1 to 4 weeks | Proximart Pay | Meter saved, low-balance reminder, token stored in history |
| Check deals | Daily | Today in your area | New deals from nearby vendors each morning |
| Read local updates | Daily | Community board, area alerts | Power outage reports, road closures, events |
| Check activity | When live | Requests, bookings, orders | Push notifications on status changes |
| Daily check-in | Daily | Proxi Points streak | Points for opening the app and completing an action |
| Sell or browse used items | Weekly | Marketplace | Saved searches with alerts |

### 6.3 Engagement guardrails

1. No fake urgency, fake scarcity or fake user counts.
2. Points never buy reviews, ratings or Integrity Score.
3. Marketing push notifications are capped at 1 per day and are opt-in.
4. Users can turn off any non-critical notification category.

## 7. Professional services discovery and profiles

Customers find professionals by keyword, category, distance, price, rating, Integrity Score, availability and verification. Each result shows enough to choose without opening the profile. Exact home addresses are never public.

### 7.1 Launch categories

Admin-managed in `service_categories`, with parent and child levels.

| Group | Categories |
| --- | --- |
| Home repairs | Electrician, Plumber, Carpenter, Painter, Welder, Tiler, Bricklayer, POP and ceiling installer, Roofer |
| Appliances and tech | AC technician, Generator repairer, Fridge repairer, Phone repairer, Laptop repairer, TV repairer, CCTV and solar installer |
| Cleaning and moving | House cleaner, Office cleaner, Laundry, Fumigation, Movers, Waste pickup |
| Beauty and grooming | Barber, Hairdresser, Makeup artist, Nail technician, Lash technician |
| Fashion | Tailor, Fashion designer, Shoe repairer |
| Events | Photographer, Videographer, Caterer, Decorator, DJ, MC, Event planner |
| Auto | Mechanic, Auto electrician, Vulcaniser, Car wash, Panel beater |
| Learning | Home tutor, Music teacher, Coding tutor, Exam lessons |
| Errands and logistics | Dispatch rider, Errand runner, Driver for hire |

### 7.2 Search and filters

| Filter | Options |
| --- | --- |
| Keyword | Free text, with typo tolerance through `pg_trgm` |
| Category | One or more |
| Location | Near me, saved area, any area in Calabar or Uyo |
| Distance | 2, 5, 10, 20 km |
| Price | Starting price range |
| Rating | 3+, 4+, 4.5+ |
| Integrity Score | 50+, 70+, 85+ |
| Availability | Today, tomorrow, this week, pick a date |
| Verification | Phone, Identity, Business, Category, Field |
| Service type | Home service, workshop visit, remote |
| Completed jobs | 1+, 10+, 50+ |

Sort options: Recommended (default), Nearest, Highest rated, Most completed jobs, Lowest starting price, Fastest response, Newest providers.

Results show as a list or on a map. The map shows area-level pins, never exact homes.

### 7.3 Recommended ranking

The recommended score is computed in a Postgres function:

| Factor | Weight |
| --- | --- |
| Text and category relevance | 30% |
| Integrity Score | 20% |
| Distance | 20% |
| Availability match | 10% |
| Price match to budget | 10% |
| Response time | 10% |

Weights are stored in `feature_flags` config so they can change without a deploy. New providers (fewer than 5 completed jobs, joined in the last 60 days) get one guaranteed slot in every 10 results and the "New Provider" label. Sponsored placements are labelled "Sponsored", sit in fixed slots, and never change rating, Integrity Score or verification.

### 7.4 Result card

Shows: photo, display name, profession, verification badge, rating with count, Integrity Score, distance, starting price, availability chip ("Available today"), completed jobs.

Actions: Save (heart), View profile (tap card), Request quote (button).

The card shows at most 6 data points. The rest lives on the profile.

### 7.5 Professional profile page

Public and server-rendered at `/p/[slug]`.

1. **Header:** cover, photo, name, profession, badges, rating, Integrity Score with "How is this calculated?" link, area and approximate distance, member since.
2. **Actions bar (sticky on phone):** Request quote, Chat, Call (only when allowed), Save, Share, Report.
3. **About:** bio, years of experience, languages, service areas listed by name, service radius.
4. **Services:** each with name, description, starting price, pricing type, typical duration. Pro plan adds service packages with fixed prices ("Full house wiring check, ₦25,000").
5. **Portfolio:** photo grid with captions, tap to open a full-screen gallery.
6. **Availability:** a 7-day view showing open and busy slots.
7. **Performance:** completed jobs, response rate, typical response time, repeat customer rate, cancellation rate. Only shown after 3 completed jobs. Before that, the profile shows "New Provider".
8. **Reviews:** verified transaction reviews only, with category ratings, photos, provider responses and an AI summary (section 18).
9. **Similar professionals nearby.**

### 7.6 Professional data fields

user\_id, display\_name, slug, primary category, secondary categories, bio, years\_experience, city\_id, base\_area\_id, base\_point (private, PostGIS), service\_radius\_km, home\_service, workshop\_address (optional public), starting\_price\_kobo, pricing\_type, availability rules, portfolio, verification level, rating\_avg, rating\_count, integrity\_score, response\_rate, median\_response\_minutes, completed\_jobs, repeat\_customer\_rate, cancellation\_rate, plan, status (draft, active, paused, suspended), created\_at, updated\_at.

Public views expose only safe columns through a Postgres view. `base_point` is never returned to other users. Distance is computed server-side and rounded to the nearest 0.5 km.

## 8. Service requests, quotations, bookings and completion

The core service flow runs request, quotes, accept, pay, booking, work, confirmation, review. Every state change goes through a Postgres function that checks who is acting and whether the transition is allowed. Every transition writes a timestamped event.

### 8.1 Service request creation

A guided flow, one question per screen, with a progress bar. Drafts save to IndexedDB and to the server.

1. What service do you need? (category search)
2. Tell us what happened or what you need done. (text, voice note option, 20 to 1,000 characters)
3. Add photos. (optional, up to 6, compressed in the browser)
4. Where do you need the service? (saved address or new address. Only the area is shown to providers before booking.)
5. When do you need it? (as soon as possible, a date and time window, or flexible)
6. What is your budget? (optional range)
7. Who should get this request? (let Proximart find matches, or pick up to 5 providers)
8. Review and send.

Matching: an Edge Function finds providers whose category matches, whose service radius covers the request point, who are available in the window, and who meet any verification requirement. It sends the request to up to 10 providers, ranked by the recommended score, with at least 2 New Provider slots when available.

### 8.2 Request states

| State | Meaning | Who moves it here |
| --- | --- | --- |
| Draft | Not sent | Customer |
| Open | Sent, waiting for quotes | Customer |
| Receiving quotes | At least one quote received | System |
| Provider selected | Customer accepted a quote | Customer |
| Booked | Payment or booking confirmed | System |
| In progress | Work started | Provider |
| Completed | Customer confirmed | Customer or auto-confirm |
| Cancelled | Stopped before completion | Customer or provider, by rules |
| Expired | No quote accepted in 7 days | System |
| Disputed | A Resolution Centre case is open | Either party |
| Resolved | Case closed | Resolution Officer |

### 8.3 Provider leads

Providers see a Leads inbox. Each lead shows request summary, category, area, approximate distance, budget, requested date, photos, request age and how many providers have quoted. The exact address is hidden until booking.

Lead actions: Send quote, Ask a question (opens chat linked to the request), Decline with reason.

Free plan providers can send 5 quotes per month. Basic allows 25. Pro allows 100. The limit is checked server-side.

### 8.4 Quotations

| Field | Notes |
| --- | --- |
| Labour cost | Kobo |
| Materials, line items | Name, quantity, unit price |
| Materials included / excluded | Text lists |
| Visit or inspection fee | Kobo |
| Transport fee | Kobo |
| Total | Computed server-side, never trusted from the client |
| Estimated duration | Hours or days |
| Proposed start date and time |  |
| Correction period | Days the provider will fix issues for free, for example 7 days |
| Deposit required | 0% to 50% of total |
| Notes |  |
| Expires at | Default 72 hours |

AI can draft a quote from the request for the provider to edit (section 18).

### 8.5 Quote comparison

Customers see quotes side by side: total, breakdown, rating, Integrity Score, completed jobs, estimated time, materials, correction period and deposit. AI can summarise differences in plain language. It never picks for the customer.

Actions per quote: Accept, Ask a question, Request a change, Decline.

### 8.6 Booking creation

Accepting a quote creates a booking inside one database transaction. The booking holds customer, provider, service, date, time window, full address (now visible to the provider), accepted quote snapshot, amounts, payment status, booking status and contact permissions.

Payment options set by the provider:

1. Pay in full now through Paystack. Funds settle to the provider through a Paystack subaccount after the customer confirms or after auto-confirmation.
2. Pay a deposit now and the balance on completion through Proximart.
3. Pay on completion through Proximart.

Proximart does not advertise escrow. The app copy says "Your payment is protected by the Resolution Centre" only once the payment and settlement setup has had a legal review.

### 8.7 Booking states

| State | Allowed next states | Who can move it |
| --- | --- | --- |
| Awaiting provider | Confirmed, Cancelled | Provider confirms. Either cancels. |
| Confirmed | Provider on the way, Cancelled, No show | Provider, customer |
| Provider on the way | Provider arrived | Provider |
| Provider arrived | Work started, No show | Provider, customer |
| Work started | Work completed | Provider |
| Work completed | Customer confirmed, Correction requested, Disputed | Customer |
| Correction requested | Work completed, Disputed | Provider, customer |
| Customer confirmed | Reviewed | System |
| Cancelled | Terminal |  |
| No show | Disputed, Terminal |  |
| Disputed | Resolved | Resolution Officer |
| Resolved | Terminal |  |

Invalid transitions return a clear error. Concurrent updates use row locks (`select ... for update`) so two taps cannot double-move a booking.

### 8.8 Booking timeline

The booking page shows a vertical timeline with each state, its time and who triggered it. "Provider on the way" can include a live location share that the provider starts and stops. Because a PWA cannot track location in the background, the provider must keep the app open while sharing.

### 8.9 Completion flow

1. The provider taps "Mark work as completed" and can attach after-photos.
2. The customer gets a push and in-app prompt: "Has the work been completed?"
3. Options: "Yes, everything is complete", "I need a correction", "Report a problem".
4. If the customer does nothing for 72 hours, the booking auto-confirms. The customer gets two reminders before that.
5. Only after confirmation does the app ask for a review.

### 8.10 Cancellation rules

| Who cancels | When | Effect |
| --- | --- | --- |
| Customer | More than 24 hours before start | Full refund minus Paystack fee |
| Customer | Less than 24 hours before start | Visit fee kept by provider if set, rest refunded |
| Provider | Any time after confirmation | Full refund to customer, Integrity Score cancellation event |
| Either | After no show by the other side | Opens a no-show case in the Resolution Centre |

All rules are stored as config, shown to both sides before booking and enforced by the refund function.

## 9. Marketplace, vendor stores and used items

The marketplace has three entry points: New (vendor stock), Used (pre-owned items from anyone) and Stores (browse by vendor). Buyers can chat, order, pay through Paystack and track delivery or pickup. Used items carry extra disclosure fields to cut disputes.

### 9.1 Product categories

Admin-managed. Launch set: Perfumes and fragrances, Clothes, Shoes, Bags, Jewellery and watches, Beauty and skincare, Hair and wigs, Phones and tablets, Phone accessories, Laptops and computers, Home appliances, Furniture, Kitchen and household, Baby and kids, Books and school supplies, Sports and fitness, Fabrics and Ankara, Food items and groceries (vendor only).

### 9.2 Marketplace browsing

Filters: category, new or used, condition, price range, area, distance, delivery available, pickup available, negotiable, seller verified, seller rating.

Sort: Recommended, Nearest, Newest, Lowest price, Highest price.

Actions on a listing: Chat, Call (when allowed), Buy, Make an offer (used items and negotiable listings), Save, Share, Report.

### 9.3 Product listing creation

| Field | Rule |
| --- | --- |
| Product name | 5 to 80 characters |
| Category | Required |
| Description | 20 to 2,000 characters. AI can draft from photos and title. |
| Price | Kobo, required |
| Negotiable | Yes or no |
| Condition | New, Like new, Good, Fair, Needs repair |
| Quantity | Vendor only. Used items default to 1. |
| Images | 1 to 10 on Free, compressed to WebP, reorder, delete, upload progress, retry |
| City and area | Defaults to profile |
| Delivery available | With fee and areas covered |
| Pickup available | Pickup area shown, exact spot shared after order |
| Known faults | Required for used items. "None" must be chosen explicitly. |
| Listing type | Vendor product or used item |

New listings from accounts under 7 days old, or in high-risk categories (phones, laptops), go to "Under review" before going live. Others go live and are checked by automated moderation rules.

### 9.4 Used item extra fields

Age of item, condition, known faults, repair history, serial number or IMEI for phones and laptops (stored privately, checked against a reported-stolen list in the database), proof of ownership upload where the category requires it (receipt or box photo), inspection available before purchase (yes or no).

### 9.5 Listing states

Draft, Under review, Active, Reserved, Sold, Out of stock, Suspended, Rejected, Removed. Sold and Removed listings stay visible to the seller and buyer only.

### 9.6 Product detail page

Gallery, name, price, negotiable tag, condition, description, known faults (highlighted for used items), seller card (name, verification, rating, Integrity Score, response time), approximate location and distance, delivery and pickup options with fees, similar items, other items from this seller.

### 9.7 Order flow

1. Select product and quantity.
2. Choose delivery or pickup.
3. Add or pick an address if delivery.
4. Review: item total, delivery fee, service fee, total.
5. Pay through Paystack checkout (card, bank transfer, USSD).
6. Server verifies payment through webhook and creates the order inside one transaction.
7. Buyer and seller get confirmation.

Offers on used items: buyer sends an offer, seller accepts, counters or declines. An accepted offer becomes a checkout with the agreed price, valid for 24 hours.

In-person deals: for used items, a buyer can choose "Meet and inspect". The buyer pays through Proximart at the meeting after inspecting, using a payment link the seller generates. The app suggests public safe meeting spots in each area (admin-managed list, for example busy malls and bank fronts).

### 9.8 Order states

| State | Next | Actor |
| --- | --- | --- |
| Awaiting seller | Confirmed, Cancelled | Seller |
| Confirmed | Preparing, Cancelled | Seller |
| Preparing | Ready for pickup, Sent | Seller |
| Ready for pickup | Delivered | Seller or buyer |
| Sent | Delivered | Seller |
| Delivered | Customer confirmed, Disputed | Buyer |
| Customer confirmed | Terminal, review opens | System |
| Cancelled | Refunded | System |
| Refunded | Terminal |  |
| Disputed | Resolved | Resolution Officer |

The seller has 24 hours to confirm, or the order auto-cancels and refunds. The buyer has 48 hours after delivery to confirm or dispute, or the order auto-confirms.

### 9.9 Vendor stores

A store page at `/s/[slug]` shows store name, logo, cover image, owner verification, category, description, area, opening hours, products with search, rating, reviews, completed order count, delivery and pickup info.

Actions: Follow store, Chat, Call, Directions (to the shop only if the vendor has a public shop address), Share, Report.

Followers get a feed entry and optional push when the store posts a new product or a deal.

### 9.10 Vendor dashboard

Vendors manage products, inventory counts, low-stock alerts, orders by status, messages, reviews with one response each, store profile, deals and promotions, payouts history, subscription and analytics (views, saves, chats, orders, conversion).

Bulk upload: Pro vendors can upload products from a CSV template.

### 9.11 Delivery

At launch, sellers handle delivery themselves and set their own fee per area. Proximart shows a list of verified dispatch riders in the Professionals section (category: Dispatch rider) that sellers and buyers can hire. A later release can add a delivery partner API.

### 9.12 Prohibited items

Stolen goods, counterfeit goods, weapons and ammunition, illegal drugs, prescription-only medicine, fake or real government documents, personal data, alcohol and tobacco to under-18s, adult content, live animals (except through approved categories later), hazardous chemicals, anything illegal under Nigerian law.

Enforcement: keyword and category rules on submit, image moderation on upload where affordable, user reports, moderator review queue, and a strike system (three confirmed strikes lead to suspension).

## 10. Rentals

Rentals let people book equipment and goods by the hour, day or week, with a refundable deposit and timestamped handover and return evidence. Availability is checked in the database, so two people can never book the same item for overlapping dates.

### 10.1 Rental categories

Cameras and lenses, Lighting, Speakers and PA systems, Projectors and screens, Generators and inverters, Canopies, chairs and tables, Event decorations, Dresses, suits and traditional attire, Tools and machinery, Furniture, Gaming consoles, Cars with driver (later release, needs extra rules), Baby gear.

### 10.2 Rental listing fields

Item name, category, images, description, quantity available, price per hour, price per day, price per week (at least one required), refundable deposit, minimum and maximum rental period, availability calendar with blocked dates, delivery available and fee, pickup area, late return fee per hour or day, damage rules in plain text, replacement value, verification requirement for renters (phone only, or identity verified), handover checklist items.

### 10.3 Rental flow

1. Customer opens the item and selects dates and times.
2. The server checks availability with a Postgres exclusion constraint on a `tstzrange` column.
3. Customer sees cost: rental fee, deposit, delivery fee, service fee, total.
4. Customer accepts the rental rules.
5. Owner approves or declines within 12 hours, or the request expires.
6. If required, the customer completes identity verification.
7. Customer pays rental fee plus deposit through Paystack.
8. Handover: both sides upload photos, an optional short video (up to 30 seconds) and notes. Both tap "Confirm handover".
9. Rental is active. Reminders go out 24 hours and 2 hours before return.
10. Return: both sides upload return evidence.
11. Owner confirms condition within 24 hours: "Returned in good condition" or "Report damage or late return".
12. Deposit is refunded in full, or partly withheld with an itemised claim.
13. The renter can dispute a deduction in the Resolution Centre within 72 hours.

Evidence uploaded at handover and return cannot be deleted by either side after confirmation.

### 10.4 Rental states

Requested, Approved, Declined, Expired, Paid, Handed over, Active, Overdue, Returned, Completed, Deposit claim, Disputed, Resolved, Cancelled.

### 10.5 Deposit handling

The deposit is collected through Paystack with the rental fee. Proximart holds it in its Paystack balance until return. Refunds go back through the Paystack Refund API to the original payment method. This setup needs a legal review before launch (section 28). Until then, owners can choose "Deposit paid directly at handover" and Proximart records it but does not hold it.

## 11. Spaces

Spaces helps people find places they can book or rent: short-let apartments, hotel rooms from small hotels without booking systems, event halls, shops, offices and co-working desks. Each listing shows real availability, so users stop calling ten agents to find one free hall.

### 11.1 Space types

| Type | Booking unit | Examples |
| --- | --- | --- |
| Short-let apartment | Night | Furnished flats in Marian, Ewet Housing |
| Hotel room | Night | Small hotels and guesthouses |
| Event hall or garden | Day or half day | Halls in Calabar for weddings, Carnival season events |
| Meeting room | Hour | Small business meetings |
| Co-working desk | Day or month | Remote workers, students |
| Shop or office for rent | Month or year (enquiry, no instant booking) | Shops near markets, office space |
| Apartment for long rent | Year (enquiry only) | Self-contain, 2-bedroom flats |

### 11.2 Space listing fields

Title, type, photos (up to 15), description, area and approximate pin (exact address after booking), capacity, bedrooms and bathrooms where relevant, amenities checklist (power backup, water, Wi-Fi, parking, security, AC, kitchen), price per unit, cleaning fee, refundable caution deposit, minimum stay, check-in and check-out times, house rules, cancellation policy (flexible, moderate, strict), availability calendar, instant book or request to book.

### 11.3 Booking flow

Same structure as rentals: choose dates, availability check through an exclusion constraint, see total, accept rules, owner approves (or instant book), pay through Paystack, check-in confirmation, check-out confirmation, caution deposit returned or claimed, review.

For long-term rentals (shops, offices, yearly apartments), Proximart handles the enquiry, viewing appointment and chat only. Proximart does not collect yearly rent at launch.

### 11.4 Space safety rules

1. Space owners must be identity verified before their first listing goes live.
2. Agents listing for landlords must upload an authorisation letter.
3. Viewing appointments happen through the app, with the time and address shared in chat.
4. Users can report fake listings. A confirmed fake listing leads to immediate suspension and an Integrity Score event.
5. "Pay before viewing" requests from owners are flagged by the chat safety filter.

## 12. Nearby places and business claiming

Nearby helps users find useful fixed places such as hotels, lounges, pharmacies and hospitals, with opening hours, distance, phone, directions and reviews. Place data starts from free OpenStreetMap data plus places Proximart adds itself. Owners can claim a place to manage it.

### 12.1 Place categories

Hotels, Restaurants and bukas, Lounges and bars, Viewing centres, Event centres, Pharmacies, Hospitals and clinics, Laboratories, Schools, Banks and ATMs, POS points, Fuel stations, Supermarkets and markets, Gyms, Salons and spas, Repair shops, Co-working spaces, Churches and mosques, Government offices, Tourist sites (Tinapa, Marina Resort, Obudu Ranch, Ibom Plaza, Ibom Tropicana).

### 12.2 Data sources

| Source | Use | Cost | Rule |
| --- | --- | --- | --- |
| OpenStreetMap (ODbL licence) | Seed names, categories, coordinates | Free | Show OpenStreetMap attribution |
| Proximart field data | Places added by City Managers, agents and users | Free | Reviewed before going live |
| Business owners | Claimed places, hours, photos, menus | Free | Verified through claims |
| Google Places API | On-demand detail when a place has thin data | Free monthly usage, then paid | Store only the Google place ID long term. Respect Google's caching limits. Behind a feature flag with a monthly budget. |

### 12.3 Place search

Filters: Near me, city, area, category, search term, open now, distance, rating, has photos, claimed and verified.

Result card: image, name, category, distance, rating, open or closed with closing time, area.

Actions: View, Directions (opens Google Maps or Apple Maps with the coordinates, no API cost), Call, Save, Share.

### 12.4 Place details

Name, photos, category, description, address, opening hours by day, phone, WhatsApp, website, price level, amenities, rating and reviews, map with pin, directions, "Claim this business" for unclaimed places, "Suggest an edit" for anyone.

Place reviews come from signed-in users with phone verification. They are labelled "Visitor review" to separate them from verified transaction reviews.

### 12.5 Business claiming

1. User taps "Claim this business".
2. Signs in and verifies phone.
3. Uploads ownership evidence: CAC certificate, utility bill in the business name, shop signage photo with the owner in frame, or a letter on letterhead.
4. Optional fast path: Proximart calls the business phone number listed on the place and reads a 6-digit code.
5. Claim goes to the verification queue.
6. A Verification Officer approves or rejects with a reason.
7. On approval, the user gets the Business Owner role and a management page for that place.

Claimed places can post deals, reply to reviews, update hours and photos, and link a vendor store or space listings.

### 12.6 Crowdsourced updates

Users can report "Closed permanently", "Wrong hours", "Wrong location" or "Moved". Three matching reports from different users flag the place for review. Users earn Proxi Points when their edit is approved.

## 13. Proximart Pay: airtime, data and bills

Proximart Pay lets users buy airtime and data and pay electricity, cable TV, internet and exam bills inside the app. It is the main daily-use feature and the first revenue line. It launches in release 1 through the VTpass API, with a second provider added later for failover.

### 13.1 Services at launch

| Service | Providers | Notes |
| --- | --- | --- |
| Airtime | MTN, Airtel, Glo, 9mobile | ₦50 to ₦50,000 per purchase |
| Data | MTN, Airtel, Glo, 9mobile, Smile, Spectranet | Plans loaded live from the provider API and cached for 1 hour |
| Electricity | PHED (Port Harcourt Electricity Distribution, which serves Cross River and Akwa Ibom), plus other DisCos for users paying for family elsewhere | Prepaid and postpaid. Meter verified before payment. |
| Cable TV | DStv, GOtv, StarTimes, Showmax | Smartcard verified before payment. Renew current bouquet or change bouquet. |
| Education | WAEC result checker, JAMB e-PIN |  |

Not offered: betting wallet funding, airtime-to-cash conversion, money transfers to third parties. These carry fraud and licensing risk. The `betting` route is removed.

### 13.2 Purchase flow

1. Open Pay, pick a service.
2. Enter or pick a phone number, meter number or smartcard number. The network is auto-detected from the phone prefix and can be changed.
3. For electricity and TV, the server verifies the number and shows the customer name. The user confirms it matches.
4. Pick an amount or a plan.
5. Review: amount, convenience fee (if any), total.
6. Pay through Paystack: saved card (one tap), bank transfer or USSD.
7. The Edge Function verifies the Paystack payment, then calls VTpass with a unique `request_id`.
8. Success screen shows the result. For electricity, it shows the token in large type with copy and share buttons.
9. Receipt saves to history and can be shared as an image or PDF.

Target: under 20 seconds from opening Pay to success for a returning user with a saved card.

### 13.3 Reliability and money safety

1. Payment first, then delivery. VTpass is only called after Paystack confirms the payment on the server.
2. Every purchase has an idempotency key. A retried request never buys twice.
3. If VTpass returns pending, a queue job requeries every 2 minutes for up to 30 minutes.
4. If VTpass fails, the Edge Function refunds the Paystack payment automatically and tells the user.
5. If the outcome is unknown after 30 minutes, the transaction goes to a Finance Officer queue. The user sees "We are confirming your purchase. You will not be charged twice."
6. The VTpass wallet balance is checked before each purchase. If the balance is low, Pay shows "Temporarily unavailable" instead of failing after payment. Finance gets an alert when the balance falls below ₦100,000.
7. Daily reconciliation compares Paystack payments, VTpass transactions and the `bill_purchases` table. Mismatches create Finance tasks.
8. The UI never shows success until the server confirms delivery.

### 13.4 Convenience features

- **Saved beneficiaries.** Name, number, network, meter or smartcard. Example: "Mum, MTN", "Shop meter".
- **Repeat last purchase** in one tap from Home.
- **Buy for a contact.** Pick from saved beneficiaries, or type a number.
- **Scheduled top-ups.** Weekly or monthly airtime or data on a saved card, using Paystack's charge authorization. The user sets it up with explicit consent and can cancel it any time. A notice goes out 24 hours before each charge.
- **Electricity reminders.** Users can set a reminder interval for prepaid meters.
- **Bulk airtime and data.** For businesses, churches, schools and event organisers. Upload or paste up to 100 numbers. Pro subscribers and approved businesses only.
- **Gift data.** Send data to a friend with a note. The friend gets an SMS or WhatsApp message with a referral link.
- **Cashback in Proxi Points** on every purchase (section 19).

### 13.5 Unit economics

The margin is thin, so the fee design matters. Paystack charges 1.5% + ₦100 per local transaction, with the ₦100 waived under ₦2,500 and a ₦2,000 cap. VTpass pays a commission per transaction that varies by product. Published API rates include about 3% on MTN data, about 3.4% on Airtel data, about 4% on 9mobile airtime and about 1.5% on DStv. Rates change, so the app reads the live commission from the VTpass API. [VTpass commission rates](https://vtpass.com/blog/?p=1226)

| Purchase | Paystack fee | Approximate commission | Net before convenience fee |
| --- | --- | --- | --- |
| ₦1,000 MTN data | ₦15 | ₦30 | +₦15 |
| ₦2,000 Airtel data | ₦30 | ₦68 | +₦38 |
| ₦5,000 electricity | ₦175 | about ₦50 | −₦125 |
| ₦12,000 DStv | ₦280 | ₦180 | −₦100 |

Rules that follow from this:

1. Small airtime and data purchases carry no convenience fee.
2. Electricity, TV and any purchase of ₦2,500 or more carry a flat convenience fee of ₦100 to ₦150, shown before payment.
3. Bank transfer through a Paystack dedicated virtual account may cost less than card checkout for repeat users. Finance confirms current fees before launch.
4. A stored-value wallet would cut per-purchase gateway fees but needs a licensed partner and legal review. It is an open decision (section 28), not a launch feature.

### 13.6 Data stored

`bill_purchases`: id, user\_id, service, provider\_code, recipient (masked in lists), amount\_kobo, fee\_kobo, commission\_kobo, paystack\_reference, vtpass\_request\_id, status (created, paid, processing, delivered, failed, refunded, needs\_review), token (electricity, encrypted at rest), raw response reference, created\_at, delivered\_at.

`beneficiaries`: id, user\_id, label, service, recipient, provider\_code, created\_at.

### 13.7 Fraud controls

1. Phone verification required before the first purchase.
2. Daily limits per user: ₦50,000 for new accounts, ₦200,000 after 30 days with no disputes.
3. Velocity checks: more than 10 purchases in 10 minutes triggers a hold.
4. Card fingerprints used across more than 3 accounts trigger a fraud flag.
5. Chargebacks lead to an immediate Pay suspension pending review.

## 14. Chat and voice calls

Chat runs on Supabase Realtime and keeps every conversation linked to its request, booking, order, rental or space. Voice calls run on LiveKit in the browser, ship in release 2 behind a feature flag, and only open once a transaction reaches an approved state.

### 14.1 Conversation types

| Context | Created when | Members |
| --- | --- | --- |
| Service request | Customer or provider taps Ask a question on a request or lead | Customer, provider |
| Booking | Booking created | Customer, provider |
| Product enquiry | Buyer taps Chat on a listing | Buyer, seller |
| Order | Order created | Buyer, seller |
| Rental or space | Rental or space request created | Renter, owner |
| Support | Ticket opened | User, support staff |
| Dispute | Case opened | Both parties, Resolution Officer |

A new chat about the same listing between the same two people reuses the existing conversation.

### 14.2 Message types

Text (up to 4,000 characters), Images (up to 6 per message, compressed), Voice notes (up to 2 minutes, recorded with the MediaRecorder API, Opus in WebM, with an AAC fallback for iOS Safari), Documents (PDF up to 10 MB), Product card, Quotation card, Booking card, Location card (area pin before booking, exact pin only within an active booking or order), Payment request card, System messages (status changes).

### 14.3 Chat behaviour

1. Messages appear in realtime through a Realtime channel per conversation, using Broadcast from the database for scale.
2. Sent, delivered and read states. Read receipts can be turned off in privacy settings.
3. Typing indicator through Presence.
4. Offline sends go to an IndexedDB outbox with a clock icon and "Waiting for network". They send automatically when the connection returns. A message that fails 3 times shows "Not sent. Tap to retry."
5. Attachments upload with a progress bar and retry. Private chat files use a private bucket and signed URLs that expire in 1 hour.
6. Message list virtualised. The first 30 messages load, older ones load on scroll.
7. Messages can be deleted for everyone within 10 minutes. After that, only for yourself. Deleted messages linked to a dispute are kept for evidence.

### 14.4 Chat safety

1. Report message, block user, report account, from the message menu and chat header.
2. A blocked user cannot message, call or see the blocker's listings.
3. A safety filter scans outgoing text for phone numbers and bank account numbers before a transaction exists, and for phrases linked to scams ("pay before viewing", "send to my personal account"). It shows a warning to the recipient, not a block: "Keep payments inside Proximart. Payments made outside Proximart are not covered by the Resolution Centre."
4. A banner at the top of each new chat: "Keep important conversations and payments inside Proximart."
5. Rate limits: 60 messages per minute per user, 20 new conversations per hour.

### 14.5 Staff access to chats

Staff cannot browse private chats. Access needs an authorised role, a linked support ticket, dispute or fraud case, a written reason and an audit log entry. The user is told that staff viewed the conversation for their case. Access lasts 24 hours and then expires.

### 14.6 Voice calls (release 2)

Rules for when a call is allowed:

1. Professional services: after a booking is confirmed, until 7 days after completion.
2. Orders: after payment, until 7 days after delivery.
3. Rentals and spaces: after approval, until 7 days after return or check-out.
4. Both sides can turn off calls in settings. Blocked users cannot call.

Call flow:

1. Caller taps Call.
2. An Edge Function checks the rules, creates a LiveKit room and returns a short-lived token. The LiveKit secret never reaches the browser.
3. The receiver gets a Realtime event if the app is open, and a Web Push notification if it is not: "Ada is calling you on Proximart". Tapping it opens the call screen.
4. Receiver accepts or declines. The caller hears ringing for up to 45 seconds.
5. In-call controls: mute, speaker (where the browser supports output selection), end, connection quality indicator, timer.
6. Call ends. A `calls` record stores caller, receiver, context, start, end, status (completed, missed, declined, failed) and duration.

Limits to accept on the web: a closed PWA cannot ring like a phone call. Users see a notification and must tap it. A missed call shows in the chat with a Call back button.

No audio is recorded or stored.

### 14.7 Phone number reveal

As a cheaper option to in-app calls, a user can reveal the other party's real phone number once a booking or order is active, if that party allows it in settings. The reveal is logged.

## 15. Trust: verification, reviews and Integrity Score

Trust rests on three parts. Verification shows who someone is. Reviews come only from completed transactions. The Integrity Score turns behaviour into one number from 0 to 100, built from logged events that users can trace. No one can pay to change any of them.

### 15.1 Verification levels

| Level | What is checked | How | Badge |
| --- | --- | --- | --- |
| Phone verified | Phone number ownership | OTP | Phone icon |
| Identity verified | Real person matches account | NIN slip or national ID, voter's card, driver's licence or passport, plus a live selfie, reviewed by a Verification Officer | Blue check |
| Business verified | Registered business | CAC certificate or business name registration, reviewed | Building icon |
| Category verified | Skill evidence | Trade certificate, association membership card, licence or 3 verified past jobs | Tool icon with category name |
| Field verified | Physical check | A City Manager or agent visits the shop or workshop and takes photos | Map pin check |

At launch, identity checks are manual to avoid per-check API fees. An automated NIN or BVN lookup through a licensed provider is added when revenue covers it, behind the `advanced_verification` flag.

Display rule: badges are explained on tap. Copy says "Verified means we checked this person's documents. It does not guarantee the quality of their work."

Documents go to a private bucket. Only Verification Officers with an open case can view them, through signed URLs that expire in 10 minutes. Every view is logged. Documents are deleted 90 days after a decision, keeping only the decision record.

### 15.2 Reviews

1. A review is only possible after a confirmed booking, confirmed order, completed rental or completed space stay.
2. One review per transaction per side. Customers review providers and sellers. Providers and sellers can rate customers privately (visible only as part of the customer's internal trust signal).
3. The review window is 14 days after completion.
4. Categories (1 to 5 stars): Overall, Quality, Communication, Punctuality, Value.
5. Optional: written feedback (up to 1,000 characters), up to 4 photos, "Would use again" yes or no.
6. Providers can respond once, publicly. They cannot edit or remove reviews.
7. Users can edit their own review once within 48 hours.
8. Reviews are labelled "Verified booking", "Verified purchase" or "Verified rental".

### 15.3 Review moderation

Report reasons: Fake, Abusive, Contains personal information, Hate speech, Unrelated, Fraudulent. A moderator can hide a review only through a recorded decision with a reason. Hidden reviews stay in the database for audit.

Fake review controls: the transaction link, device and payment fingerprint checks between reviewer and provider, a flag when a provider gets several 5-star reviews from accounts created in the same week, and a confirmed fake review leads to removal plus an Integrity Score event for the provider.

### 15.4 Integrity Score

Range 0 to 100. Shown on profiles, stores and listings. Version-tagged so the formula can change.

| Factor | Max points | How it is measured |
| --- | --- | --- |
| Identity verification | 15 | Phone 3, Identity 8, Business 2, Category 1, Field 1 |
| Completion rate | 20 | Completed jobs or orders divided by accepted ones, last 180 days |
| Verified review quality | 20 | Bayesian average of overall ratings, so 2 reviews cannot outweigh 50 |
| Punctuality | 10 | Share of bookings where the provider marked arrival within the time window, confirmed by the customer |
| Response performance | 10 | Median first response time and response rate to leads and enquiries |
| Dispute history | 10 | Starts at 10. Confirmed complaints subtract points. Appeals won restore them. |
| Repeat customers | 5 | Share of customers who booked or bought again |
| Profile quality | 5 | Photo, bio, services, portfolio, availability filled in |
| Account history | 5 | Account age and clean history |

### 15.5 Integrity events

The score is never edited directly. A `integrity_events` table records every change. A Postgres function recomputes the score from events and stats, nightly through Cron and immediately after key events.

Event fields: id, subject\_user\_id, event\_type, points, reason, related\_entity\_type, related\_entity\_id, created\_by (system or staff ID), score\_version, created\_at.

Example events: identity\_verified, job\_completed, positive\_review, negative\_review, no\_show, confirmed\_complaint, provider\_cancellation, fake\_listing\_confirmed, appeal\_successful, late\_rental\_return.

Staff can only add events through the Resolution Centre decision flow. They cannot write the score column.

### 15.6 Transparency

Tapping the score opens "How is this score calculated?" with plain language: "The Integrity Score reflects verification, completed jobs, reviews, punctuality, response time, repeat customers and confirmed complaints. It goes up when people deliver what they promise."

Providers see their own breakdown by factor, recent events, and tips: "Reply to leads within 1 hour to improve your response score."

### 15.7 New provider fairness

New providers show "New Provider" instead of a score until they complete 3 jobs or orders. They start with a neutral base for ranking, get guaranteed slots in search and matching (section 7.3), and their first 3 jobs count with extra weight so a good start shows quickly.

### 15.8 Customer trust signal

Providers see a simple customer signal before accepting a booking: phone verified, number of completed bookings, and any confirmed no-shows. No public score for customers.

## 16. Payments, settlements, subscriptions and revenue model

Paystack handles every naira that moves through Proximart: bookings, orders, rentals, spaces, Proximart Pay, subscriptions, refunds and payouts. The server never trusts a client "payment successful" message. Revenue comes from six small streams so no single one has to carry the business.

### 16.1 Payment types

Service booking (full or deposit), Product order, Rental (fee plus deposit), Space booking (fee plus caution deposit), Proximart Pay purchase, Provider subscription, Promotion purchase, Refund, Provider or vendor settlement.

### 16.2 Payment states

Created, Pending, Successful, Failed, Abandoned, Refunded, Partially refunded, Reversed (chargeback).

### 16.3 Payment flow

1. Client calls the `payments` Edge Function with the item reference and an idempotency key.
2. The function loads the price from the database, computes fees and total, creates a `payments` row with a unique reference, and initialises a Paystack transaction.
3. The client opens Paystack Popup (inline checkout) or redirects to Paystack checkout.
4. Paystack sends a webhook to `payment-webhook`.
5. The webhook function verifies the `x-paystack-signature` HMAC, stores the raw event in `webhook_events`, rejects duplicates by event ID, and returns 200 within 2 seconds.
6. A queue job processes the event: verifies the transaction through the Paystack verify endpoint, checks amount and currency match, then updates the payment and the linked booking, order or purchase inside one database transaction.
7. The client listens on Realtime for the status change and shows success only then.

### 16.4 Settlements

1. Each provider, vendor, rental owner and space owner adds a payout bank account. The account name is resolved through Paystack's resolve endpoint and must match the verified name.
2. Proximart creates a Paystack subaccount per payee.
3. For bookings and orders, Proximart uses split payments: the platform fee goes to Proximart and the rest goes to the payee's subaccount. Where funds need to wait for confirmation, Proximart collects to its own balance and pays out by Paystack Transfer after confirmation.
4. Payout schedule: daily batch after confirmation, minimum payout ₦1,000.
5. Changing a payout account needs re-authentication, triggers an SMS alert and holds payouts for 24 hours.
6. Every settlement writes a `settlements` row and an audit entry.

Copy rule: Proximart never says "escrow" in the app or marketing until a lawyer reviews the payment structure.

### 16.5 Refunds

Refund sources: customer cancellation, provider or vendor cancellation, failed Proximart Pay delivery, Resolution Centre decision, failed fulfilment. Stored fields: original payment, reason, amount, requester, approver, Paystack refund reference, status. Full refunds under ₦20,000 from automatic rules run without staff. All others need a Finance Officer. One payment can never be refunded beyond its original amount, enforced by a database constraint.

### 16.6 Provider subscriptions

On the web, no app store billing applies. Subscriptions use Paystack Plans and Subscriptions with card or bank authorization.

| Feature | Free (₦0) | Basic (₦1,000/month) | Pro (₦2,500/month) |
| --- | --- | --- | --- |
| Active listings (products, rentals, spaces) | 5 | 25 | 100 |
| Quotes per month | 5 | 25 | 100 |
| Portfolio photos | 12 | 40 | 100 |
| Availability calendar | Basic | Full | Full |
| Analytics | Views only | Views, saves, chats | Full funnel, customer history |
| Service packages | No | No | Yes |
| Promotion tools and deals | 1 deal per month | 4 deals per month | Unlimited deals, boosted slots discount |
| Bulk product upload | No | No | Yes |
| Bulk airtime and data | No | No | Yes |
| Invoices and receipts | Basic | Branded | Branded, exportable |
| Support | Standard | Faster | Priority |
| Badge | None | None | "Pro" label (does not change ranking) |

Pricing is stored in the `plans` table, not in code. Annual plans offer two months free. A 14-day Basic trial is offered once per account.

Entitlements are server-side. A `subscription_entitlements` row holds `max_active_listings`, `monthly_quote_limit`, `analytics_level`, `priority_support`, `service_packages`, `promotion_tools`. Database functions check these before inserts. Paystack subscription webhooks update the row. When a payment fails, the provider gets a 7-day grace period, then drops to Free without losing data (extra listings are paused, not deleted).

### 16.7 Revenue streams

| Stream | How it works | Starts |
| --- | --- | --- |
| Service commission | 5% of the booking value, charged to the provider, minimum ₦100, cap ₦5,000 | Release 1 |
| Marketplace commission | 3% of the order value for vendors, 0% for used items under ₦20,000 to grow supply | Release 1 |
| Proximart Pay | Provider commission plus convenience fee on large bills (section 13.5) | Release 1 |
| Subscriptions | Basic and Pro plans | Release 1 |
| Promotions | Boosted listings and featured slots. ₦500 per listing per 3 days, ₦2,000 for a Home slot for a day in one area. Labelled Sponsored. | Release 2 |
| Rental and space fees | 5% service fee on rentals and space bookings | Release 2 |
| Customer service fee | Small flat fee on bookings and orders, for example ₦50 | Decide after launch data |

All fees are shown before payment. No hidden charges.

### 16.8 Money rules

1. All amounts are integers in kobo. No floating point anywhere.
2. Totals are always computed server-side.
3. Every payment, refund, settlement and bill purchase uses an idempotency key stored in `idempotency_keys`.
4. Booking confirmation, order confirmation, payment recording, rental reservation, refunds and multi-row score updates run inside Postgres transactions.
5. Offline actions that involve money never show success.

## 17. Resolution Centre, support and moderation

The Resolution Centre settles problems between users with evidence and a written decision. Support answers questions and fixes account problems. Moderation removes harmful content. Each has its own queue, staff role and audit trail.

### 17.1 Resolution Centre case types

Provider did not arrive, Customer did not appear, Incomplete work, Poor service, Incorrect price charged, Product not delivered, Product different from description, Undisclosed used-item fault, Rental damage, Late rental return, Deposit disagreement, Space not as described, Space owner cancelled on arrival, Proximart Pay purchase not delivered, Harassment, Fraud, Fake review, Payment dispute.

### 17.2 Dispute flow

1. User opens the transaction and taps "Report a problem".
2. Picks the issue type.
3. Describes it (required, 30 to 2,000 characters).
4. Picks the outcome they want: correction, partial refund, full refund, replacement, other.
5. Uploads evidence: photos, video up to 30 seconds, documents.
6. Submits. A case number is shown, for example RC-2026-000123.
7. Settlement on that transaction pauses.
8. The other party is notified and has 48 hours to respond with their side and evidence.
9. The parties can settle between themselves inside the case. A mutual agreement closes the case.
10. If not settled, a Resolution Officer investigates. Linked messages, quote, booking, payment, handover evidence and timeline events attach automatically.
11. Decision issued in writing with reasons, within 5 working days of the response deadline.
12. Outcome applied automatically: refund, payout release, score event, warning or restriction.
13. Either side can appeal once within 7 days. A different officer reviews the appeal.

### 17.3 Outcomes

No action, Warning, Service correction, Partial refund, Full refund, Replacement, Review removal, Integrity Score adjustment through an event, Account restriction, Temporary suspension, Permanent suspension (needs Super Administrator approval after human review).

### 17.4 Evidence rules

Evidence is stored in a private bucket. Neither party can delete evidence once a case opens. Messages linked to a case cannot be deleted for everyone. Evidence is kept for 2 years after case closure, then deleted.

### 17.5 Help and support

1. Help Centre with searchable articles, grouped by topic. Articles are public pages for search engines.
2. Contact support opens a ticket. Types: Account, Payment, Proximart Pay, Booking, Product or order, Rental, Space, Verification, Subscription, Safety, Technical problem, Other.
3. AI suggests articles and categorises the ticket before a person sees it.
4. Tickets have a conversation thread with attachments, status (Open, Waiting for you, Waiting for us, Resolved, Closed), and history.
5. Safety tickets go to the top of the queue.
6. Response targets: Safety 2 hours, Payment and Proximart Pay 6 hours, others 24 hours, during staffed hours (8am to 10pm WAT).
7. A WhatsApp Business number links into the same ticket system as a fallback for users who cannot sign in.

### 17.6 Moderation

Reportable: user, professional, product, store, rental, space, message, review, place, image.

Reasons: Fraud, Fake account, Stolen item, Counterfeit item, Harassment, Hate speech, Sexual content, Spam, Prohibited item, Misleading information, Privacy violation, Intellectual property issue.

Automated rules run on submit: banned keyword list, price outlier check (a new iPhone listed at 20% of market price), duplicate image hash check, new account velocity limits. Matches go to the moderation queue instead of live.

Moderator actions: approve, remove with reason, request edit, warn user, temporary suspend, escalate. Every action is logged. The user is told what was removed and why, and can appeal once.

### 17.7 Fraud flags

The `fraud_flags` table records signals: shared card across many accounts, many accounts from one device, repeated chargebacks, off-platform payment requests in chat, rapid listing creation, review rings. Flags feed a review queue. Flags alone never ban anyone without human review.

## 18. AI assistant: Ask Proximart

Ask Proximart turns plain requests into real searches across professionals, products, rentals, spaces and places. It only answers from Proximart's own data through controlled tools. It never invents providers, prices, ratings or availability, and it never moves money.

### 18.1 Entry points

The sparkle icon in the Home search bar, the Ask tab inside Explore, the "Compare with AI" button on quote comparison, "Summarise reviews" on profiles, "Draft with AI" on quotes and listings, and the support ticket form.

Placeholder: "Tell me what you need." Example: "I need a plumber around Marian tomorrow morning. My budget is ₦15,000."

### 18.2 What it does

| Task | Example | Output |
| --- | --- | --- |
| Parse a request | "Plumber around Marian tomorrow morning, ₦15k" | Editable filter chips: Plumber, Marian, Tomorrow 8am to 12pm, Up to ₦15,000 |
| Recommend professionals | Same | Up to 5 results. Each says why it matches, distance, rating, Integrity Score, price, availability, completed jobs. |
| Product search | "Fairly used iPhone below ₦300,000 around Uyo" | Marketplace filters and results |
| Rental and space search | "Hall for 200 guests in Calabar on 20 December" | Spaces with that date free |
| Place search | "Pharmacy open now near me" | Open places sorted by distance |
| Compare quotes | Customer has 3 quotes | Plain summary of price, materials, timing, correction period, reputation. No pick. |
| Summarise reviews | Provider with 30 reviews | 2 to 3 themes, only if supported by several reviews |
| Draft a quote | Provider opens a lead | Line items and notes for the provider to edit |
| Draft a listing | Seller uploads photos and a title | Description and suggested category |
| Turn a request into a service request | "Fix my leaking kitchen sink" | Prefilled request flow |
| Support triage | User describes a problem | Suggested article and ticket category |
| Pay intent | "Buy ₦2,000 MTN data for my wife" | Prefilled Pay sheet. User confirms and pays. AI never completes payment. |

### 18.3 Architecture

1. The client calls the `ai-assistant` Edge Function with the user's session.
2. The function calls the AI provider through an internal `LLMProvider` interface. The default model is a low-cost model with a free API tier. The interface supports switching to OpenAI's Responses API or another provider by config.
3. The model gets a fixed tool list: `search_professionals`, `search_products`, `search_rentals`, `search_spaces`, `search_places`, `get_profile_summary`, `get_reviews_for_summary`, `get_my_quotes`, `prefill_service_request`, `prefill_pay`, `search_help_articles`.
4. Each tool is a typed function with Zod-validated input that calls a Postgres function as the signed-in user, so RLS applies. The AI never writes SQL and never sees other users' private data.
5. Results return to the client as structured cards, not free text, so every name, price and rating shown comes straight from the database.

### 18.4 Safety

1. Prompt injection: listing text, reviews and messages passed to the model are wrapped and marked as untrusted data. The system prompt tells the model to ignore instructions inside them.
2. Data exfiltration: tools return only fields the user could already see in the app.
3. Fabrication: the UI only renders entities returned by tools. Free text that names a provider not in the tool results is dropped.
4. Financial actions: AI can only prefill forms. The user confirms every payment in the normal flow.
5. Cost: per-user limit of 20 AI requests per day on Free, 100 on Pro. A global daily token budget switches AI off through the `ai_assistant` feature flag when reached. Repeated identical queries hit a cache.
6. Logging: prompts and outputs are logged for 30 days with personal data stripped, for quality review.

### 18.5 Fallback

When AI is off or over budget, the search bar uses keyword and category matching with simple rules for areas and dates ("tomorrow", "Marian"). Users still get results.

## 19. Growth and daily-use features

These features give people a reason to open Proximart every day and to bring their friends, at near-zero cost. Most reuse tables and flows that already exist for listings, chat and payments. Rewards are funded from commission, never from cash the company does not have.

### 19.1 Feature summary

| # | Feature | Daily-use or growth effect | Build cost | Running cost | Release |
| --- | --- | --- | --- | --- | --- |
| 1 | Proxi Points and streaks | Daily opens | Low | Funded by Pay commission | 1 |
| 2 | Referral rewards | New users | Low | Capped per referral | 1 |
| 3 | Light Status ("Is there light?") | Daily opens, very local | Low | Free | 1 |
| 4 | Today's Deals | Daily opens, vendor value | Low | Free | 1 |
| 5 | Campus hub (UNICAL, UNIUYO, AKSU and others) | Dense early user base | Medium | Free | 1 |
| 6 | WhatsApp share cards and store import | Vendor supply, free traffic | Low | Free | 1 |
| 7 | Request an item (reverse marketplace) | Demand capture | Low | Free | 1 |
| 8 | Saved searches and alerts | Return visits | Low | Free | 1 |
| 9 | Emergency and essential directory | Trust, habit | Low | Free | 1 |
| 10 | Community board and area alerts | Daily opens | Medium | Moderation time | 2 |
| 11 | Market price check | Daily opens | Medium | Free | 2 |
| 12 | Errands and dispatch requests | Frequent transactions | Medium | Free | 2 |
| 13 | Local events and festive hub | Seasonal spikes | Medium | Free | 2 |
| 14 | Home care reminders | Repeat bookings | Low | Free | 2 |
| 15 | Provider business tools | Provider retention | Medium | Free | 2 |
| 16 | Proximart Agents | Offline users, Pay volume | Medium | Commission share | 2 |
| 17 | Group buy | Vendor sales, sharing | Medium | Free | 3 |
| 18 | Local gigs and jobs board | Daily browsing, artisans | Medium | Free | 3 |
| 19 | Pidgin language and Lite mode | Reach, low-data users | Medium | Free | 3 |

### 19.2 Feature details

**1. Proxi Points and streaks.** Users earn points for useful actions: a Proximart Pay purchase (1 point per ₦100), a completed booking or order, a review, an approved place edit, a daily check-in streak. Points redeem as discounts on Proximart Pay (for example 500 points = ₦50 off data) and on service fees. The point value is set below the commission earned, so every point is paid for. Points expire after 12 months. Points never buy reviews, scores or ranking.

**2. Referral rewards.** Every user gets a link and a code. When a referred friend verifies their phone and completes a first transaction of ₦1,000 or more, both get ₦200 in Proximart Pay credit, usable only on airtime or data. Caps: 20 rewarded referrals per user per month. Fraud checks block self-referrals by device, card and phone. Providers who refer other providers get one free month of Basic after the referral completes 3 jobs.

**3. Light Status.** A crowdsourced power supply map by area. Users tap "Light is on" or "Light is off" for their area. The app shows the current status and the last change time for each area in Calabar and Uyo, with a 24-hour history. It links to buying electricity units. This gives people a reason to open the app several times a day. Abuse control: one vote per user per area per 30 minutes, phone verified users only, weighted by account age.

**4. Today's Deals.** Verified vendors, restaurants, salons and lounges post time-limited offers ("20% off perfumes today", "Free drink with any meal, 6pm to 9pm"). Deals show on Home by area and expire automatically. Free plan vendors get 1 deal per month, paid plans more. Users can follow stores to get deal alerts.

**5. Campus hub.** A section for each university: University of Calabar, University of Uyo, Akwa Ibom State University, University of Cross River State and others. It covers student-to-student used items, hostel and lodge listings in Spaces, campus-area vendors, tutors, laundry, and Proximart Pay. Students verify with a school email or student ID for a "Student" badge. Campus ambassadors run the hub and earn referral rewards. Students are dense, mobile and price sensitive, so this is the fastest way to reach early users.

**6. WhatsApp share cards and store import.** Every profile, product, store, rental and space has a share button that creates a WhatsApp-ready image card with price, photo and link. Vendors can paste product names, prices and photos from their WhatsApp catalogue into a bulk add screen. Most local vendors already sell on WhatsApp Status, so this turns their existing habit into Proximart traffic.

**7. Request an item.** Buyers post what they want ("Used PS5 under ₦350,000 in Calabar"). Matching sellers get notified and reply with offers in chat. This captures demand when no listing exists yet.

**8. Saved searches and alerts.** Users save any search with filters. When a new matching listing, space date or provider appears, they get a push. Limited to 10 saved searches per user.

**9. Emergency and essential directory.** A page per city with hospitals with emergency units, 24-hour pharmacies, police, fire service, ambulance numbers, FRSC, and blood banks. Admin-managed and reviewed monthly. Works offline once loaded.

**10. Community board and area alerts.** Short posts tagged by area: lost and found, road closures, flooding, security alerts, community events, recommendations. Posts need phone verification. Moderators review reported posts. Users can follow areas.

**11. Market price check.** Crowdsourced prices for common items at markets such as Watt Market and Marian Market in Calabar, and Akpan Andem Market in Uyo: rice, garri, palm oil, tomatoes, fuel and others. Users submit prices with the market and date. The app shows a median and a trend. Contributors earn points.

**12. Errands and dispatch requests.** A fast request type: "Pick up a parcel from Watt Market and deliver to State Housing". Nearby verified dispatch riders and errand runners send prices. It reuses the request and quote flow with a short form.

**13. Local events and festive hub.** Event listings with free RSVP: concerts, church programmes, tech meetups, fairs. Each December a Calabar Carnival and festive hub groups events, short lets, event halls, rentals, makeup artists, photographers and transport. Paid ticketing comes later through Paystack.

**14. Home care reminders.** After a booking for AC servicing, generator servicing, fumigation or similar, the app offers a reminder: "Your AC was serviced on 6 December. Book again in 3 months?" One tap rebooks the same provider.

**15. Provider business tools.** Simple invoice and receipt generator, customer list with past jobs, job calendar, earnings summary, and a printable QR code poster that links to the provider's profile for their shop or workshop. These make Proximart part of how providers run their business, not just a lead source.

**16. Proximart Agents.** POS operators, shop owners and community leaders sign up as agents. They help people sign up, list their skills or shops, and buy airtime, data and electricity through the agent's account. Agents earn a share of commission on Pay sales and a bonus for each onboarded provider who completes 3 jobs. This reaches people who are not comfortable with apps yet.

**17. Group buy.** A vendor sets a group price that unlocks when a set number of buyers join within a time limit ("₦18,000 each when 5 people buy"). Buyers share the link to fill the group. If the group does not fill, nobody is charged. Payment is taken only when the group completes, using saved card authorization.

**18. Local gigs and jobs board.** Short-term gigs (event ushers, cleaners for a day, helpers for moving) and simple job posts from local businesses. Applicants apply with their Proximart profile. Free to post at launch.

**19. Pidgin language and Lite mode.** A Nigerian Pidgin interface option for core flows. Lite mode loads text-first pages with smaller images for users on slow networks or small data bundles.

### 19.3 Launch growth plan with zero budget

1. Seed supply first. Before public launch, onboard 150 providers and 50 vendors per city through local tech communities, campus ambassadors, artisan associations and market unions. Field-verify the first 50 providers per city.
2. Launch with Proximart Pay and the campus hubs as the main reasons to sign up.
3. Publish city and category pages for local search terms. Every listing is a public page that search engines can index.
4. Run share-card campaigns on WhatsApp Status through vendors and ambassadors.
5. Partner with churches, estates and student unions for bulk data and event listings.
6. Measure weekly: new users, phone-verified users, first transaction rate, Pay repeat rate, provider response rate.

## 20. Notifications

In-app and Web Push notifications are free, so they carry almost everything. Email is second. SMS is used only for OTP and critical security or payment messages, because each SMS costs money.

### 20.1 Channels

| Channel | Cost | Use |
| --- | --- | --- |
| In-app notification centre | Free | Every notification |
| Web Push (VAPID) | Free | Time-sensitive events, for users who allowed push |
| Email (Resend) | Free tier | Receipts, security alerts, weekly summary, users without push |
| SMS (Termii) | Paid | OTP, new device sign-in, payout account change, failed Pay purchase not auto-refunded |
| WhatsApp (later) | Paid per conversation | OTP fallback, order updates for users who opt in |

### 20.2 Events

| Event | In-app | Push | Email | SMS |
| --- | --- | --- | --- | --- |
| New message | Yes | Yes | No | No |
| New service request (provider) | Yes | Yes | No | No |
| New quote | Yes | Yes | No | No |
| Quote accepted | Yes | Yes | Yes | No |
| Booking confirmed | Yes | Yes | Yes | No |
| Booking reminder (24h, 2h) | Yes | Yes | No | No |
| Provider on the way, arrived | Yes | Yes | No | No |
| Work completed, confirm request | Yes | Yes | No | No |
| Product enquiry | Yes | Yes | No | No |
| Order update | Yes | Yes | No | No |
| Payment confirmed | Yes | Yes | Yes | No |
| Proximart Pay delivered | Yes | Yes | No | No |
| Proximart Pay failed and refunded | Yes | Yes | Yes | No |
| Proximart Pay stuck for review | Yes | Yes | Yes | Yes |
| Refund update | Yes | Yes | Yes | No |
| Review reminder | Yes | Yes | No | No |
| Dispute update | Yes | Yes | Yes | No |
| Verification result | Yes | Yes | Yes | No |
| Subscription renewal, failure | Yes | Yes | Yes | No |
| New sign-in on new device | Yes | Yes | Yes | Yes |
| Payout account changed | Yes | Yes | Yes | Yes |
| Incoming call | Yes | Yes | No | No |
| Deals from followed stores | Yes | Optional | No | No |
| Saved search match | Yes | Optional | No | No |
| Light Status change in followed area | Yes | Optional | No | No |
| Weekly summary | No | No | Optional | No |

### 20.3 Notification centre

Grouped by category: Messages, Requests, Bookings, Orders, Pay, Payments, Reviews, Support, Security, Community. Each item links to its screen. Users can mark one or all as read. Items older than 90 days are deleted.

### 20.4 Preferences

Stored per user per category per channel in `notification_preferences`. Security and payment-critical notifications cannot be turned off. Quiet hours (default 10pm to 7am WAT) hold non-urgent pushes until morning. Marketing pushes are opt-in and capped at one per day.

### 20.5 Delivery

A database trigger inserts a `notifications` row and enqueues a job. The `notifications` Edge Function sends Web Push to every stored subscription for the user, removes expired subscriptions (HTTP 404 or 410), and falls back to email for critical events if push fails.

## 21. Administration and operations

Admin lives inside the same web app under `/admin`, gated by staff roles, MFA and server-side checks. On the web, admin screens get full desktop layouts with tables, filters and bulk actions, and still work on a phone for urgent tasks.

### 21.1 Admin sections

| Section | Main tasks |
| --- | --- |
| Dashboard | Live counts and trends from real data only |
| Users | Search, view, restrict, suspend, reset MFA, view sessions |
| Verification | Queue of identity, business, category and field checks, business claims |
| Professionals, Vendors, Stores | Review, pause, feature flags per account |
| Listings | Products, used items, rentals, spaces. Review queue, remove, restore. |
| Bookings, Orders, Rentals, Space bookings | Search, timeline view, force state changes with reason |
| Payments | Search by reference, status, reconcile |
| Refunds | Approve, reject, history |
| Proximart Pay | Transactions, stuck purchases queue, VTpass balance, daily reconciliation report |
| Reviews | Reported reviews, decisions |
| Disputes | Resolution Centre queue, assignment, decisions, appeals |
| Reports and moderation | Reported content queue, fraud flags |
| Support | Ticket queue, SLAs, canned replies |
| Places | Add, edit, merge duplicates, claims |
| Categories, Cities, Areas | Add, edit, reorder, set Home quick actions |
| Subscriptions and plans | Plans, prices, entitlements, active subscribers |
| Integrity Score | View events per user, add events only through decisions |
| Promotions and deals | Approve sponsored slots, view deal performance |
| Community and Light Status | Reported posts, vote abuse |
| Agents and ambassadors | Applications, performance, commission payouts |
| Feature flags | Toggle features, set rollout percentage, per city |
| Free tier usage | Supabase database size, storage, egress, Edge Function calls, Cloudflare requests, SMS spend, AI spend |
| Audit logs | Search all sensitive actions |

### 21.2 Dashboard metrics

Total users, phone-verified users, active providers, new registrations (today, 7 days), open service requests, bookings by status, orders by status, Proximart Pay volume and count, payment success rate, open disputes, pending verifications, reported listings, Calabar versus Uyo split for each metric. All numbers come from live queries or materialised views refreshed every 15 minutes.

### 21.3 Audit log

Every sensitive staff action writes to `audit_logs`: staff user, role at the time, action, table, record ID, previous value, new value, reason (required), time, IP address and user agent. The table is append-only. No role can update or delete rows, enforced by RLS and a trigger.

### 21.4 Operations runbook

The `docs/runbooks` folder covers: Paystack outage, VTpass outage or low balance, Supabase free tier near limit, database restore, leaked secret rotation, mass spam attack, fake listing wave, chargeback handling, and staff offboarding.

### 21.5 City operations

Each city has a City Manager who manages areas, categories shown on Home, field verifications, agents, ambassadors and local partnerships. City-level settings (launch status, featured categories, safe meeting spots, emergency directory) live in the `cities` table and its related tables, so a third city can launch with data, not code.

## 22. Security and privacy

Proximart handles real money, real addresses, identity documents and private messages, so security is a launch requirement, not a later phase. The design follows OWASP ASVS and the OWASP API Security Top 10, least privilege, defence in depth and privacy by design. Nigerian data handling follows the Nigeria Data Protection Act 2023.

### 22.1 Web application security

| Control | Implementation |
| --- | --- |
| Session storage | httpOnly, Secure, SameSite=Lax cookies through `@supabase/ssr`. No tokens in localStorage. |
| Content Security Policy | Strict CSP with nonces. Allowed hosts listed explicitly: Supabase, Paystack, Cloudflare, map tiles, PostHog, Sentry, LiveKit. |
| Other headers | HSTS with preload, X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy limiting camera, microphone and geolocation to self, frame-ancestors none |
| CSRF | SameSite cookies plus origin checks on mutating requests |
| XSS | React escaping, no `dangerouslySetInnerHTML` on user content, sanitised rich text where needed |
| Bot protection | Cloudflare Turnstile on sign-up, sign-in after failures, listing creation, reviews, reports, contact forms |
| Rate limiting | Postgres-based limits per user and IP on Edge Functions and RPCs, plus Cloudflare rate limiting rules on the free plan |
| Passkeys | WebAuthn for sign-in and re-authentication before sensitive actions |
| Dependency security | Dependabot, `pnpm audit` in CI, lockfile committed |
| Secret scanning | GitHub secret scanning and a pre-commit hook |
| Logging | Never log passwords, OTPs, tokens, full document images, bank account numbers or card data. Sentry and PostHog scrub PII. |

### 22.2 Database security

RLS is enabled on every table in the `public` schema. A CI check fails the build if any table lacks RLS. Policies prevent users from:

- Reading another user's private profile, addresses, phone or email
- Reading messages in conversations they are not a member of
- Editing another provider's services, listings or store
- Editing bookings, orders or rentals except through state-change functions
- Editing ratings, reviews they do not own, payments, refunds, settlements, Integrity Scores, integrity events or entitlements
- Reading verification documents or dispute evidence they are not party to
- Reading admin tables or audit logs
- Granting themselves roles

Public data is exposed through views with only safe columns. `security definer` functions set `search_path` explicitly and check `auth.uid()` and roles at the top. The service role key exists only in Edge Function secrets.

Every policy has pgTAP tests that sign in as owner, other user, visitor and each staff role, and assert allowed and denied actions.

### 22.3 Payment security

Unique references, server-side amount calculation, Paystack webhook HMAC verification, transaction re-verification through the API, duplicate event detection, idempotency keys, database constraints against over-refund, append-only `payment_events`, daily reconciliation. No card data ever touches Proximart servers.

### 22.4 File upload security

1. Uploads go through signed upload URLs created by an Edge Function after checking the user's right to upload to that path.
2. The server checks MIME type by file signature, extension, and size (images 8 MB before compression, documents 10 MB, video 30 MB).
3. File names are generated as UUIDs. Original names are never used in paths.
4. EXIF location data is stripped from images in the browser before upload and checked again on the server.
5. Public buckets: listing images, portfolio, store images, place photos. Private buckets: verification documents, dispute evidence, chat attachments, handover evidence.
6. Private files use signed URLs with short expiry.

### 22.5 Location privacy

Provider and seller home locations are never public. Public views show city, area and distance rounded to 0.5 km. Exact addresses are released only inside an active booking, order, rental or space booking, and hidden again 7 days after it closes. Map pins for people are placed at area level.

### 22.6 Privacy rights

Users can: download their data (JSON export by email within 7 days), correct their data, change location permission, opt out of marketing, clear search history and recommendation history, and delete their account.

### 22.7 Account deletion

1. The user starts deletion from Account, then Delete account.
2. The app lists active bookings, orders, rentals, disputes and pending payouts. These must close first.
3. The app explains that payment and tax records are kept for the legally required period in anonymised form.
4. A 14-day grace period follows. Signing in cancels deletion.
5. After 14 days, a job deletes or anonymises personal data, removes listings, replaces the name on reviews with "Former Proximart user" and deletes files.

### 22.8 Data retention

| Data | Kept for |
| --- | --- |
| Chat messages | 2 years after the last message, unless linked to a dispute |
| Identity documents | 90 days after the verification decision |
| Dispute evidence | 2 years after case closure |
| Support tickets | 2 years after closure |
| Payment, refund, settlement, bill purchase records | 6 years, for financial and tax rules |
| Audit logs | 6 years |
| Search history | 90 days |
| Analytics events | 13 months |
| Deleted account data | Anonymised after 14 days, except records above |

### 22.9 Security testing before each release

Try to break each feature for: broken access control and IDOR, authentication bypass, privilege escalation, SQL injection through RPC inputs, API abuse and rate limit bypass, malicious file uploads, payment replay, duplicate webhooks, duplicate refunds, double Pay delivery, fake reviews, Integrity Score manipulation, message leakage, address leakage, document leakage, entitlement manipulation, AI prompt injection, search scraping, spam and brute force. Findings and fixes go in `docs/security/findings.md`.

## 23. Data model

One Postgres database holds all product data, grouped into the domains below. Every table has `id uuid`, `created_at timestamptz` and `updated_at timestamptz`. Money columns are `bigint` in kobo with a `_kobo` suffix. Locations use PostGIS `geography(Point, 4326)`. Status columns use Postgres enums.

### 23.1 Tables by domain

| Domain | Tables |
| --- | --- |
| Identity and access | profiles, user\_roles, staff\_roles, sessions\_meta, passkeys\_meta, devices, blocked\_users |
| Geography | cities, areas, addresses, safe\_meeting\_spots |
| Professionals | professional\_profiles, service\_categories, professional\_services, service\_packages, service\_areas, availability\_rules, availability\_exceptions, portfolio\_items |
| Verification | verification\_cases, verification\_documents, business\_claims |
| Commerce | stores, store\_followers, product\_categories, products, product\_images, inventory, offers, orders, order\_items, order\_events, item\_requests |
| Rentals | rental\_items, rental\_terms, rental\_bookings, rental\_events, handover\_evidence |
| Spaces | spaces, space\_images, space\_amenities, space\_bookings, space\_events |
| Services flow | service\_requests, request\_images, request\_invitations, quotations, quotation\_items, bookings, booking\_events |
| Places | places, place\_photos, place\_hours, place\_reviews, place\_edit\_suggestions |
| Proximart Pay | bill\_services, bill\_purchases, beneficiaries, scheduled\_topups, vtpass\_reconciliation |
| Messaging | conversations, conversation\_members, messages, message\_attachments, message\_reports, calls |
| Trust | reviews, review\_responses, review\_reports, integrity\_scores, integrity\_events, fraud\_flags |
| Money | payments, payment\_events, refunds, settlements, payout\_accounts, plans, subscriptions, subscription\_entitlements, promotions, idempotency\_keys, webhook\_events |
| Resolution and support | disputes, dispute\_evidence, dispute\_responses, dispute\_decisions, appeals, support\_cases, support\_messages, help\_articles, moderation\_reports, moderation\_actions |
| Engagement | saved\_items, saved\_searches, search\_history, notifications, notification\_preferences, push\_subscriptions, points\_ledger, referrals, deals, community\_posts, light\_status\_votes, market\_prices, events, home\_care\_reminders, group\_buys, group\_buy\_members, gigs, agents, agent\_commissions |
| Platform | feature\_flags, app\_config, analytics\_events, audit\_logs, admin\_usage\_snapshots |

### 23.2 Key design rules

1. Normalise core entities. Use views and materialised views for read-heavy screens such as Home and search results.
2. State changes go through functions such as `booking_transition(booking_id, to_state, reason)` that lock the row, validate the transition table, write the event row and send the notification in one transaction.
3. Double booking is prevented with exclusion constraints on `tstzrange` columns in `rental_bookings`, `space_bookings` and provider availability.
4. Points use an append-only `points_ledger`. The balance is a sum, never a stored number users can edit.
5. Search uses a generated `tsvector` column with a GIN index, a `pg_trgm` GIN index on names, and a GiST index on location columns. A `search(query, filters, point, radius)` function returns ranked results for every listing type.
6. Soft delete with `deleted_at` on user content, so disputes keep their evidence.
7. Foreign keys everywhere, with `on delete restrict` on money and dispute tables.
8. Every migration is reversible where possible and tested against a copy of the seed data in CI.

### 23.3 Storage budget on the free plan

The 500 MB database limit is the tightest free constraint. Planned controls:

1. Store text only in the database. Images and files go to Storage.
2. Archive `analytics_events` to a monthly file in R2 and delete rows older than 90 days. PostHog holds product analytics.
3. Delete notifications older than 90 days and search history older than 90 days.
4. Keep `webhook_events` raw payloads for 30 days, then keep only the parsed fields.
5. Watch table sizes on the admin free tier usage page. Upgrade to Supabase Pro at 400 MB.

### 23.4 Seed data

`seed.sql` loads: Calabar and Uyo with areas (Calabar: Marian, State Housing, Etta Agbor, Calabar South, 8 Miles, Satellite Town, Ikot Ansa, Atimbo, Big Qua, UNICAL area. Uyo: Shelter Afrique, Ewet Housing, Oron Road, Aka Road, Nwaniba Road, Ikot Ekpene Road, Itam, Abak Road, Use Offot, UNIUYO area), all categories, plans, feature flags, help articles, the emergency directory, and demo listings clearly marked `is_demo = true`. Demo data never appears in production.

## 24. Performance, offline, accessibility, design and PWA requirements

Proximart must feel fast on a low-cost Android phone over a weak 3G or 4G connection. That means a small JavaScript bundle, small images, cached data and clear offline states. It must also work with screen readers and large text.

### 24.1 Performance budgets

| Metric | Target on a mid-range Android over slow 4G |
| --- | --- |
| Largest Contentful Paint | Under 2.5 s |
| Interaction to Next Paint | Under 200 ms |
| Cumulative Layout Shift | Under 0.1 |
| First-load JavaScript per route | Under 170 KB compressed |
| Listing image | Under 150 KB WebP, served at the displayed size |
| Thumbnail | Under 40 KB |
| Home data payload | Under 60 KB JSON |
| Search response (server) | Under 400 ms at p95 |
| Chat message delivery | Under 1 s at p95 on a good connection |

Techniques: React Server Components for public pages, route-level code splitting, dynamic imports for maps, charts, calls and the AI panel, `next/font` with two Inter weights, Supabase image transformations or pre-sized uploads, TanStack Query caching with stale-while-revalidate, virtualised lists, pagination by cursor, debounced search inputs, and a Lighthouse CI budget check on every pull request.

### 24.2 Offline and poor network

| Feature | Offline behaviour |
| --- | --- |
| App shell, Home, categories | Served from the service worker cache. Shows last cached data with "Last updated 2 hours ago". |
| Viewed profiles and listings | Last 50 cached in IndexedDB |
| Service request and listing drafts | Saved to IndexedDB every 5 seconds, sync when online |
| Chat | Outbox with pending state, auto-send on reconnect |
| Image uploads | Queued with retry and progress |
| Proximart Pay and all payments | Disabled offline with a clear message. Never shown as successful. |
| Emergency directory | Fully available offline once loaded |

A global banner shows "You are offline" and "Back online". TanStack Query retries with exponential backoff (3 tries) and refetches on reconnect. Realtime channels resubscribe on reconnect and refetch missed changes since the last seen timestamp.

### 24.3 PWA requirements

1. Valid manifest with icons including maskable, screenshots for richer install UI on Android, `display: standalone`, theme colour and shortcuts (Buy data, Ask Proximart, Activity).
2. Service worker through Serwist: precache the app shell, runtime cache images (cache-first, 30 days, 200 entries), API reads (network-first with fallback), fonts (cache-first).
3. Web Push with VAPID keys. Permission is requested only after an action that benefits from it, such as sending a request or placing an order.
4. Share target so users can share an image from their gallery into "Sell this item".
5. Update flow: when a new version is deployed, show "A new version is ready. Refresh."
6. iOS specifics: Home Screen install instructions, `apple-touch-icon`, status bar style, safe area insets, and a note that push needs install.
7. Badging API for unread counts where supported.

### 24.4 Accessibility

Target WCAG 2.2 AA. Requirements: semantic HTML and ARIA only where needed, every control labelled, logical focus order, visible focus rings, skip links, colour contrast 4.5:1 for text, status never shown by colour alone (icons and words with every state), text resizes to 200% without loss, `prefers-reduced-motion` respected, forms announce errors next to fields, 44 px touch targets, tested with TalkBack on Android Chrome and VoiceOver on iOS Safari, axe checks in CI.

### 24.5 Design system

One token file drives Tailwind and components. The brand palette must be chosen (section 28). Until then, the tokens use the header palette from PRD v1:

| Token | Value | Use |
| --- | --- | --- |
| brand-primary | Forest Teal #0E4937 | Headers, primary buttons |
| brand-accent | Lime Green #72BF00 | Highlights, success accents |
| brand-action | Vivid Orange #FF5D00 | Key calls to action, deals |
| brand-surface | Light Beige #FBE9D1 | Warm section backgrounds |
| background | #F5F8F5 | Page background |
| text-primary | #101A14 | Body text |
| text-secondary | #667068 | Supporting text |

Also defined: error, success, warning, info, border, disabled, overlay, focus, pressed, selected and skeleton tokens, each checked for contrast. Vivid Orange on white fails contrast for small text, so it is used for large text, icons and button fills with white bold text checked at 3:1 for large text only.

Type scale (Inter): Display 32, H1 28, H2 24, H3 20, Title 18, Body Large 17, Body 16, Body Small 14, Caption 12, Button 16 semibold, Label 14 medium. Spacing: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Radius: small 6, medium 10, large 16, extra large 24, full. Elevation: two light shadow levels only.

Component states: default, hover (desktop), pressed, focused, loading, disabled, error, selected. Data components: loading skeleton, empty, error with retry, offline, permission denied.

Visual direction: trustworthy, clean, local, friendly, simple. Real photos of local people and places where possible. No heavy gradients, no fake user counts, no fake reviews. Demo data is labelled.

### 24.6 Copy style

Plain words: "Choose your area", not "Configure geographical service coordinates". "Send your price", not "Submit financial quotation". Errors say what happened and what to do: "We could not send your request. Check your internet connection and try again." Never "Error 400".

Empty states: "We could not find a match nearby. Try another area or increase your search distance." "No requests yet. Complete your profile and keep your availability updated." "Your conversations will appear here."

## 25. Testing and quality

Every pull request runs lint, type check, unit tests, component tests, pgTAP database tests and an accessibility scan. End-to-end tests run on every merge to main and before each release. Money, permissions and state transitions need the deepest coverage.

### 25.1 Test layers

| Layer | Tool | Covers | Coverage target |
| --- | --- | --- | --- |
| Unit | Vitest | Fee and total calculation, Zod schemas, ranking helpers, date and money formatting | 90% for `packages/shared` money and validation code |
| Component | Vitest and React Testing Library | Forms, cards, empty, error and offline states | Every shared component |
| Database | pgTAP through `supabase test db` | Every RLS policy, every state transition function, constraints, triggers | Every policy and function |
| Edge Functions | Deno test with mocked providers | Paystack, VTpass, webhooks, idempotency, refunds | Every function |
| End-to-end | Playwright on Chromium (Android profile) and WebKit (iPhone profile) | Core journeys in section 25.2 | All core journeys |
| Accessibility | axe-core in Playwright, manual TalkBack and VoiceOver passes | All public and core screens | Zero serious violations |
| Performance | Lighthouse CI with budgets | Home, search, profile, product, Pay | Budgets in section 24.1 |
| Security | Scripted abuse tests, OWASP ZAP baseline scan | Section 22.9 list | Before each release |

### 25.2 Core end-to-end journeys

1. Visitor browses, searches and is asked to sign in at a gated action.
2. Sign up, verify phone, choose city and area, choose roles.
3. Customer creates a service request, receives 2 quotes, compares, accepts, pays, tracks, confirms, reviews.
4. Provider onboards, receives a lead, sends a quote, completes a booking, gets paid.
5. Buyer finds a used phone, makes an offer, pays, receives, confirms, reviews.
6. Vendor creates a store, adds products, receives and fulfils an order.
7. Renter books a camera, both sides record handover and return, deposit refunded.
8. Guest books a short let, checks in, checks out, deposit refunded.
9. User buys data with a saved card. Second test: VTpass fails and the payment auto-refunds.
10. User opens a dispute, other party responds, officer decides, refund applied.
11. Staff member without permission tries to open a verification document and is refused.

### 25.3 Testing matrix

| Area | Cases |
| --- | --- |
| Authentication | Correct login, wrong password, expired session, revoked session, duplicate account, suspended account, OTP retry limits |
| Location | Permission granted, denied, GPS off, manual area, invalid coordinate |
| Search | Results, no results, slow response, offline, pagination, typo tolerance |
| Requests | Create, edit, submit, cancel, expire |
| Bookings | Valid transitions, invalid transitions, concurrent updates, auto-confirm |
| Chat | Send, receive, offline send, block, report, attachment, safety warning |
| Payments | Success, failure, abandoned, duplicate webhook, refund, partial refund, chargeback |
| Proximart Pay | Success, pending then success, failure with refund, unknown outcome to review, low VTpass balance, wrong meter number |
| Reviews | Eligible, ineligible, duplicate, edit window, report |
| Security | Unauthorised access, role escalation, data leakage, file access, token tampering |

### 25.4 Devices and networks

Devices: a low-cost Android phone (2 GB RAM), a mid-range Android, a recent Android, an older supported iPhone, a recent iPhone, a small screen (360 px), a tablet and a laptop for admin.

Networks: Wi-Fi, 4G, slow 4G, 3G throttling in Chrome DevTools, intermittent connection, offline, connection restored.

### 25.5 Release checklist

All tests green, migrations applied to staging, RLS check passing, free tier usage below 70%, feature flags set, Sentry release created, rollback plan written, changelog updated, staff briefed on new features.

## 26. Release plan and roadmap

Proximart ships in four releases. Each one starts only when the gate before it is met, not on a fixed date. Release 1 is the public launch in Calabar and Uyo. It is built around services, marketplace and Proximart Pay, because those create both trust and a daily habit.

&#91;embedded content: Release roadmap · 4 releases, 3 gates\]

The launch release (highlighted) carries the core flows. Everything in later releases is already supported by the data model, so it ships by turning on feature flags.

### 26.1 Release 1 scope

1. Authentication, sessions, roles, visitor mode, PWA install (sections 3 to 5)
2. Home with Pay row, deals, campus hubs, Light Status (sections 6 and 19)
3. Professional discovery, profiles, requests, quotes, bookings, completion (sections 7 and 8)
4. Marketplace, used items, vendor stores, orders (section 9)
5. Proximart Pay: airtime, data, electricity, cable TV, education (section 13)
6. Chat without calls (section 14)
7. Verification (manual), reviews, Integrity Score (section 15)
8. Paystack payments, settlements, subscriptions (section 16)
9. Resolution Centre, support, moderation (section 17)
10. Notifications (section 20), admin (section 21), referrals and Proxi Points (section 19)

### 26.2 Build order inside each release

Work in vertical slices. Each slice ships UI, database, RLS, server logic, states, analytics, notifications, tests and docs together.

1. Foundation: repo, Next.js, TypeScript, Tailwind tokens, components, Supabase, environments, Sentry, PostHog, CI.
2. Identity: sign-up, sign-in, phone verification, sessions, roles, onboarding.
3. Discovery: cities, areas, location, search, categories, Home.
4. Services: profiles, requests, quotes, bookings, timeline, completion.
5. Messaging: chat, attachments, outbox, safety.
6. Commerce: stores, products, used items, offers, orders.
7. Money: Paystack payments, webhooks, refunds, settlements, subscriptions.
8. Proximart Pay: VTpass integration, beneficiaries, reconciliation.
9. Trust: reviews, Integrity Score, verification, reports, Resolution Centre.
10. Operations: admin, audit logs, free tier usage page.
11. Growth: referrals, points, deals, campus hubs, Light Status, share cards.
12. Finalisation: security audit, end-to-end tests, performance and accessibility audit, docs.

### 26.3 Launch timing

Aim the public launch before a high-traffic local season, such as the December festive and Carnival period in Calabar, with supply seeded at least 4 weeks earlier.

### 26.4 Stage reports

After each major stage the team writes a short report: features implemented, significant files, migrations, environment variables, tests run, security controls, and what is still mocked or missing. Nothing is called finished while it is still mocked.

## 27. Success metrics

The north star is weekly transacting users: people who complete at least one paid action (booking, order, rental, space booking or Proximart Pay purchase) in a week. The targets below are starting goals for the first 6 months after public launch, to be reset once real data arrives.

### 27.1 Targets at month 6

| Metric | Target | Why it matters |
| --- | --- | --- |
| Registered users | 15,000 across both cities | Reach |
| Phone-verified users | 60% of registered | Intent to transact |
| Weekly transacting users | 2,500 | North star |
| Proximart Pay repeat rate | 40% of Pay users buy again within 14 days | Daily habit |
| Active providers (responded to a lead in 30 days) | 500 | Supply health |
| Lead response rate | 70% within 2 hours | Customer experience |
| Request to booking conversion | 25% | Marketplace match quality |
| Dispute rate | Under 3% of bookings and orders | Trust |
| PWA install rate | 20% of monthly active users | Retention |
| Day-30 retention | 25% | Stickiness |
| Paid provider subscriptions | 100 | Revenue |
| Monthly revenue | Enough to cover Supabase Pro and Workers Paid (about US$30) by month 3 | Self-funding |

### 27.2 Analytics events

Tracked in PostHog with no personal data: sign\_up, phone\_verified, onboarding\_completed, search, ai\_search, profile\_viewed, request\_created, quote\_sent, quote\_received, quote\_accepted, booking\_created, payment\_succeeded, work\_completed, booking\_confirmed, review\_submitted, product\_enquiry, order\_created, rental\_requested, space\_booked, pay\_purchase\_started, pay\_purchase\_delivered, pay\_purchase\_failed, referral\_sent, referral\_completed, deal\_viewed, light\_status\_voted, support\_ticket\_created, dispute\_opened, subscription\_started, subscription\_cancelled, pwa\_installed, push\_enabled.

### 27.3 Operational metrics

Cold start time, route transition time, search latency, API error rate, payment success rate, Pay delivery success rate, webhook processing lag, crash-free sessions (Sentry), free tier usage per service.

## 28. Open decisions

These decisions block parts of the build or carry legal or money risk. Each needs an owner and a date.

- [ ] **Brand palette.** PRD v1 lists two palettes: Lime Green, Light Beige, Vivid Orange and Forest Teal, or Pine Green and Mint Green. Pick one before the design system is built. Section 24.5 assumes the first.
- [ ] **Holding funds.** Can Proximart collect payments into its own Paystack balance and release them after confirmation, including rental and space deposits? Needs a lawyer familiar with CBN rules. Until answered, use split payments and direct deposits.
- [ ] **Wallet for Proximart Pay.** A stored balance would cut gateway fees on bill payments. It needs a licensed partner (bank or licensed payment service provider) and legal review.
- [ ] **Bills provider contract.** Confirm VTpass API commission rates, wallet funding terms and settlement before launch. Pick a second provider for failover.
- [ ] **Commission rates.** Confirm 5% on services and 3% on vendor orders after talking to 20 providers and 20 vendors in each city.
- [ ] **Subscription prices.** Confirm ₦1,000 Basic and ₦2,500 Pro with providers before launch.
- [ ] **Identity verification method.** Manual review at launch. Choose an automated NIN or BVN provider and budget once revenue allows.
- [ ] **Domain.** Register `proximart.ng` or `proximart.com.ng` and confirm trademark search.
- [ ] **Company registration.** CAC registration is needed for a live Paystack account and VTpass API access.
- [ ] **Data protection.** Name a data protection lead and check whether NDPC registration applies.
- [ ] **Staffed support hours.** Who covers support and Resolution Centre at launch, and for which hours.
- [ ] **AI provider.** Confirm the free API tier terms of the chosen model allow commercial use and Nigerian users.
