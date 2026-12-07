# Backend schema plan — B1 review draft

This is the B1 design baseline, updated with a B2 implementation note below. Sources: all exports in `packages/shared/src`, every interface in `apps/web/src/data/types.ts`, all mock repository implementations and fixtures in `apps/web/src/data/mock`, and the PRD v2. Domain tables beyond B2 remain proposed. UI DTOs are projections, not a reason to duplicate private fields in public rows.

## Contract-wide rules

Every proposed public table gets `id uuid primary key default gen_random_uuid()`, `created_at timestamptz not null default now()`, `updated_at timestamptz not null default now()` with the shared trigger. User content also gets `deleted_at timestamptz`. A column marked `FK` references the named table and defaults to `on delete restrict`; child rows that contain no financial, trust, or evidence record may use cascade only where noted. `K` means `bigint not null check (value >= 0)` and every such field ends in `_kobo`. Signed adjustments use a separately named signed `bigint` plus an event type. `E(name)` means a Postgres enum. Every public table has RLS and no policy until its complete use case lands. `D` means the `is_demo boolean not null default false` flag; demo rows are excluded in production views. All timestamps are `timestamptz`; business dates use `date`, appointment windows `tstzrange`. File columns hold Storage paths only, never bytes or arbitrary third-party URLs.

Index notation: `u` unique; `b` btree; `g` GIN; `s` GiST; `p` partial. Every FK has a btree index unless its leftmost columns are already covered. Searchable names get `pg_trgm` GIN and generated `tsvector` GIN. Public location is an area centroid; exact `geography(Point,4326)` is in a private table with GiST. Distance is computed by a server function and rounded to 0.5 km. Cursor lists sort by `(created_at,id)` or an explicitly indexed ranking key, cap `limit` at 48, and bind the cursor to the filter hash.

Where a UI DTO has a polymorphic `kind`/`id` pair, the database instead stores typed nullable FK columns with a `num_nonnulls(...) = 1` constraint. The pair is a read projection. This applies to payments (`booking_id`, `order_id`, `rental_booking_id`, `space_booking_id`, `bill_purchase_id`, `subscription_id`, `promotion_id`), disputes (the four transaction FKs), reviews (professional/store/rental/space/place subject FKs and eligible transaction FKs), conversations (request/booking/order/product/rental/space FKs), moderation reports, promotions, saved items and deals. The relevant unique/index listed as `(kind,id)` is implemented as one partial index per typed FK. This avoids unenforced UUID references, especially in money and evidence records.

Access shorthand: **P** public read of active rows only, **O** owner only, **T** transaction parties only, **S** staff role and city scope only, **X** service role or audited security-definer RPC only. Staff sensitive reads use a reason and audit entry. Public reads use safe views/RPCs, not joined private tables. No client has direct write access to status, money, trust, events, entitlements or audit columns. Edge Functions use `service_role` only after authenticating the user or verifying a signed provider webhook. No table below is a client-side wallet or stored balance.

### UI repository operation inventory

The following lists every method in `Repositories`. “Read” includes derived, aggregated and external-verification lookups; “write” includes auth actions and mock-local state changes. Mock implementations currently keep many writes in `localStorage`, derive counts and totals from fixtures, simulate latency/failures, and return demo records. They are behaviour examples, not an authority for real payment success.

| Repository | Reads / queries | Mutations / commands |
| --- | --- | --- |
| `geo` | `listCities`, `getCity`, `listAreas`, `getArea` | — |
| `professionals` | `list`, `getBySlug`, `listRelated`, `listServices` | — |
| `stores` | `list`, `getBySlug`, `listDeals`, `isFollowing` | `setFollowing` |
| `products` | `list`, `listUsed`, `getBySlug`, `getUsedBySlug`, `listForStore`, `listSimilar`, `listFromSeller` | — |
| `rentals` | `list`, `getBySlug`, `listBookedDates` | — |
| `spaces` | `list`, `getBySlug`, `listBookedDates` | — |
| `places` | `list`, `getBySlug` | `claim`, `suggestEdit` |
| `deals` | `list` | — |
| `bills` | `list`, `get`, `listPlans`, `receipts`, `receipt`, `verifyMeter`, `verifyCable`, `beneficiaries`, `schedules` | `purchase` |
| `reviews` | `listForSubject` | — |
| `trust` | `getIntegrityBreakdown` | — |
| `cart` | `get` | `add`, `updateQuantity`, `remove`, `clear` |
| `bookings` | `listMine`, `get`, `getDetail` | `decide`, `submitReview` |
| `orders` | `listMine`, `get`, `getDetail` | `confirmReceipt` |
| `requests` | `listMine`, `listQuotes`, `get`, `compare` | `create`, `acceptQuote`, `declineQuote` |
| `conversations` | `list`, `get`, `listMessages` | `send`, `markRead`, `report`, `block` |
| `notifications` | `list`, `unreadCount`, `preferences` | `markRead`, `markAllRead`, `savePreferences` |
| `disputes` | `listMine`, `get` | `create`, `appeal` |
| `search` | `counts`, `suggest`, `listSaved` | `save`, `remove` |
| `customer` | `listAddresses`, `activeItems`, `recentlyViewed`, `points`, `referral`, `tickets`, `deleteBlockers` | `addAddress`, `removeAddress`, `recordView`, `createTicket`, `replyTicket`, `requestDeletion` |
| `auth` | `isPasskeySupported`, `getSession`, `listSessions`, `listPasskeys` | `startPhoneSignUp`, `startEmailSignUp`, `startGoogleSignUp`, `verifyCode`, `resendCode`, `completeSignUp`, `signInWithPassword`, `startPhoneSignIn`, `verifySignInCode`, `signInWithGoogle`, `signInWithPasskey`, `requestPasswordReset`, `verifyResetCode`, `resetPassword`, `signOut`, `revokeSession`, `revokeOtherSessions`, `changePassword`, `startPhoneChange`, `confirmPhoneChange`, `removePasskey` |
| `onboarding` | `getDraft`, `checkStoreSlug`, `listBanks`, `resolveAccount`, `searchClaimablePlaces` | `saveDraft`, `completeDraft`, `discardDraft` |
| `workspace` | `overview`, `stats`, `earnings`, `invoices`, `customers`, `reviews` | `setAvailability`, `upgradePlan`, `changePayoutAccount`, `createInvoice`, `replyToReview`, `reportReview` |
| `pro` | `leads`, `lead`, `bookings`, `booking`, `services`, `packages`, `portfolio`, `availability`, `analytics` | `declineLead`, `sendQuote`, `advanceBooking`, `saveService`, `savePackage`, `reorderPortfolio`, `addPortfolio`, `removePortfolio`, `saveAvailability` |
| `store` | `products`, `product`, `orders`, `order`, `deals`, `profile` | `saveProduct`, `deleteProduct`, `adjustStock`, `importRows`, `setOrderStatus`, `saveDeal`, `saveProfile` |
| `rentalManage` | `items`, `item`, `blocks`, `requests`, `rentals` | `saveItem`, `blockDates`, `unblockDates`, `decideRequest`, `captureEvidence`, `submitClaim` |
| `spaceManage` | `spaces`, `space`, `days`, `reservations`, `enquiries` | `saveSpace`, `setDay`, `setReservationStatus`, `releaseDeposit`, `answerEnquiry` |
| `businessManage` | `place`, `reviews`, `deals` | `savePlace`, `replyToReview`, `saveDeal` |
| `admin` | `dashboard`, `users`, `user`, `verificationCases`, `verificationCase`, `claims`, `listings`, `transactions`, `payments`, `payment`, `refunds`, `payTransactions`, `reconciliation`, `reportedReviews`, `disputes`, `dispute`, `reports`, `tickets`, `ticket`, `places`, `categories`, `cities`, `plans`, `integrityEvents`, `promotions`, `communityPosts`, `agents`, `flags`, `freeTier`, `audit` | `updateUserStatus`, `resetMfa`, `recommendBan`, `logDocumentView`, `decideVerification`, `decideClaim`, `removeListing`, `restoreListing`, `forceTransactionState`, `decideRefund`, `requeryPay`, `refundPay`, `decideReview`, `assignDispute`, `accessDisputeMessages`, `decideDispute`, `decideReport`, `replyTicket`, `addTicketNote`, `setTicketStatus`, `savePlace`, `saveCategory`, `reorderCategories`, `saveCity`, `savePlan`, `addIntegrityEvent`, `decidePromotion`, `moderatePost`, `saveAgent`, `saveFlag` |

`activeItems`, dashboards, seller stats, search counts/suggestions, comparison cards, earnings, free-tier usage and analytics are SQL projections/aggregates over source tables. `mock-checkout`, OTP simulation, bill verification, bank resolution, passkeys, push and calls require external integrations; a repository method must not turn them into a fake persisted success.

## Table catalogue

The columns below are **in addition to the common id/created_at/updated_at columns**. `?` means nullable. `status` always uses the domain enum named in the state-machine section. `D`/`deleted_at` apply where noted by the conventions above. Indexes listed are additional to PK and FK indexes. Every row names its frontend DTO or repository projection. Arrays of simple tags may use `text[]`; money lines, parties, evidence and event history are relational rows, not JSON blobs.

### Identity, geography, catalogue and verification

| Table · access · serves | Columns and constraints | Additional indexes |
| --- | --- | --- |
| `accounts` · P/O · `User`, `Profile`, `AdminUser` (exists) | `auth_user_id uuid FK auth.users u`, `display_name text`, `avatar_path text?`, `state E(profile_state)`, `deleted_at`; active public view | `(created_at,id) p active` |
| `account_private` · O/S · auth/account DTO (exists) | `account_id uuid FK accounts u`, `phone_e164 text?`, `contact_email text?`; phone E.164 check | `phone_e164 u p not null` after verified normalization |
| `staff_memberships` · S/X · `StaffMember`, `AdminSession` (exists) | `account_id uuid FK accounts`, `role E(staff_role)`, `city text?`, `revoked_at`; city required iff city manager | `(account_id,role) u p active` |
| `audit_logs` · S/X · `AuditEntry` (exists) | `actor_id uuid? FK accounts`, `actor_role E(staff_role)?`, `action text`, `table_name text`, `record_id uuid`, `before_row jsonb?`, `after_row jsonb?`, `reason text`; immutable trigger | `(table_name,record_id,created_at desc)` |
| `user_roles` · O/S · `AuthAccount.workspaces`, `WorkspaceRole` | `account_id uuid FK accounts`, `role E(workspace_role)`, `granted_at timestamptz`, `revoked_at timestamptz?`; no self-grant without onboarding RPC | `(account_id,role) u p active` |
| `sessions_meta` · O/S · `DeviceSession`, `AdminSession` | `account_id uuid FK accounts`, `auth_session_id uuid u`, `device_label text`, `last_seen_at timestamptz`, `ip_hash bytea`, `mfa_at timestamptz?`, `revoked_at timestamptz?` | `(account_id,last_seen_at desc)` |
| `passkeys_meta` · O · `PasskeySummary` | `account_id uuid FK accounts`, `credential_id_hash bytea u`, `label text`, `last_used_at timestamptz?`, `revoked_at timestamptz?`; actual credential in Auth/WebAuthn provider | `(account_id,created_at desc)` |
| `devices` · O · notification delivery | `account_id uuid FK accounts`, `installation_id uuid u`, `platform text`, `last_seen_at timestamptz`, `trusted_at timestamptz?` | `(account_id,last_seen_at desc)` |
| `blocked_users` · O · conversation block | `blocker_id uuid FK accounts`, `blocked_id uuid FK accounts`, `deleted_at`; distinct users | `(blocker_id,blocked_id) u p live` |
| `onboarding_drafts` · O · `OnboardingDraft` | `account_id uuid FK accounts`, `role E(workspace_role)`, `step int check >= 0`, `payload jsonb` size capped, `completed_at timestamptz?`, `expires_at timestamptz` | `(account_id,role) u`, `expires_at` |
| `account_deletion_requests` · O/S · `DeleteAccountBlocker` | `account_id uuid FK accounts u`, `reason text`, `scheduled_for timestamptz`, `cancelled_at timestamptz?`, `executed_at timestamptz?` | `scheduled_for p pending` |
| `cities` · P · `City`, `AdminCityRecord` | `slug E(city_slug) u`, `name text`, `state text`, `state_code char(2)`, `timezone text default Africa/Lagos`, `centroid geography(Point,4326)`, `active bool`, D | `centroid s`, `slug u` |
| `areas` · P · `Area` | `city_id uuid FK cities`, `slug text`, `name text`, `blurb text`, `centroid geography(Point,4326)`, `active bool`, D | `(city_id,slug) u`, `centroid s` |
| `addresses` · O/T when transaction active · `Address`, order/booking delivery | `account_id uuid FK accounts`, `area_id uuid FK areas`, `label text`, `recipient text`, `phone_e164 text`, `line1 text`, `line2 text?`, `point geography(Point,4326)?`, `is_default bool`, `deleted_at` | `(account_id) p default`, `point s` |
| `safe_meeting_spots` · P · used item safe meetup | `area_id uuid FK areas`, `name text`, `description text`, `point geography(Point,4326)`, `active bool` | `point s`, `(area_id,active)` |
| `service_categories` · P · `ProfessionalCategory`, search | `slug text u`, `name text`, `parent_id uuid? FK self`, `sort_order int`, `active bool`, D | `(parent_id,sort_order)` |
| `product_categories` · P · `StoreCategory`, `AdminCategory` | `slug text u`, `name text`, `parent_id uuid? FK self`, `sort_order int`, `active bool`, D | `(parent_id,sort_order)` |
| `professional_profiles` · P/O · `Professional`, `Profile`, `Lead` | `account_id uuid FK accounts u`, `slug text u`, `display_name text`, `business_name text?`, `headline text`, `bio text`, `category_id uuid FK service_categories`, `city_id uuid FK cities`, `area_id uuid FK areas`, `starting_price_kobo K`, `price_unit E(price_unit)`, `service_radius_km int`, `accepting_new_work bool`, `status E(listing_status)`, `deleted_at`, D | `slug u p active`, `(city_id,category_id,status)`, name trigram, search GIN |
| `professional_private` · O/S/T limited · booking detail | `professional_id uuid FK professional_profiles u`, `base_point geography(Point,4326)`, `contact_phone_e164 text?`, `workshop_address text?` | `base_point s` |
| `professional_services` · P/O · `Service`, `ServiceItem` | `professional_id uuid FK professional_profiles`, `name text`, `description text`, `price_kobo K`, `price_unit E(price_unit)`, `duration_minutes int? check >0`, `active bool`, `deleted_at` | `(professional_id,active,name)` |
| `service_packages` · P/O · `ServicePackage`, `ProfessionalPackage` | `professional_id uuid FK professional_profiles`, `name text`, `description text`, `price_kobo K`, `includes text[]`, `active bool`, `deleted_at` | `(professional_id,active)` |
| `service_areas` · P/O · provider search | `professional_id uuid FK professional_profiles`, `area_id uuid FK areas`; pair unique | `(professional_id,area_id) u`, `(area_id,professional_id)` |
| `availability_rules` · P/O · `AvailabilityRule` | `professional_id uuid FK professional_profiles`, `weekday smallint check 0..6`, `start_local time`, `end_local time`, `timezone text`; end > start | `(professional_id,weekday,start_local)` |
| `availability_exceptions` · P/O · `AvailabilityException` | `professional_id uuid FK professional_profiles`, `slot tstzrange`, `available bool`, `note text?`; nonempty range | `(professional_id,slot) s` |
| `portfolio_items` · P/O · `PortfolioItem` | `professional_id uuid FK professional_profiles`, `storage_path text`, `title text`, `note text?`, `sort_order int`, `deleted_at` | `(professional_id,sort_order) u p live` |
| `verification_cases` · O/S · `VerificationCase` | `account_id uuid FK accounts`, `kind E(verification_kind)`, `status E(verification_status)`, `submitted_at timestamptz`, `decided_at timestamptz?`, `decided_by uuid? FK accounts`, `reason text?` | `(status,submitted_at) p open`, `(account_id,kind,created_at desc)` |
| `verification_documents` · O/S with audited reason · verification DTO | `case_id uuid FK verification_cases`, `storage_path text u`, `kind text`, `masked_number text?`, `retention_due_at timestamptz`, `deleted_at`; immutable decision snapshot | `(case_id,kind)`, `retention_due_at` |
| `business_claims` · O/S · `BusinessClaim` | `place_id uuid FK places`, `claimant_id uuid FK accounts`, `phone_e164 text`, `role_text text`, `status E(claim_status)`, `call_verified bool`, `decided_by uuid? FK accounts`, `reason text?`, `deleted_at` | `(place_id,status) p pending`, `(claimant_id,created_at desc)` |

### Commerce, services, rentals, spaces and places

| Table · access · serves | Columns and constraints | Additional indexes |
| --- | --- | --- |
| `stores` · P/O · `Store`, `StoreProfile` | `owner_id uuid FK accounts`, `slug text u`, `name text`, `tagline text`, `description text`, `category_id uuid FK product_categories`, `city_id uuid FK cities`, `area_id uuid FK areas`, `logo_path text?`, `cover_path text?`, `delivery_fee_kobo K`, `delivery_radius_km int`, `status E(listing_status)`, `deleted_at`, D | `slug u`, `(city_id,category_id,status)`, name trigram |
| `store_private` · O/T limited · pickup, delivery | `store_id uuid FK stores u`, `exact_point geography(Point,4326)?`, `phone_e164 text?`, `private_address text?`, `public_shop_address text?` | `exact_point s` |
| `store_followers` · O for follower and store owner aggregate · following | `store_id uuid FK stores`, `account_id uuid FK accounts`, `deleted_at` | `(store_id,account_id) u p live`, `(account_id,created_at desc)` |
| `products` · P/O · `Product`, `SellerProduct` | `store_id uuid FK stores`, `slug text u`, `name text`, `description text`, `category_id uuid FK product_categories`, `condition E(product_condition)`, `price_kobo K`, `compare_at_price_kobo bigint? check >=0`, `status E(listing_status)`, `tags text[]`, `deleted_at`, D | `(store_id,status,created_at desc)`, `(category_id,status,created_at desc)`, search GIN |
| `product_images` · P/O · product gallery | `product_id uuid FK products`, `storage_path text u`, `alt text`, `sort_order int` | `(product_id,sort_order) u` |
| `inventory` · O/X · stock | `product_id uuid FK products u`, `available_qty int check >=0`, `reserved_qty int check >=0`, `version bigint check >=0` | `(product_id,version)` |
| `product_variants` · P/O · `ProductVariant` | `product_id uuid FK products`, `axis E(variant_axis)`, `value text`, `sku text?`, `price_delta_kobo bigint check >=0` plus adjustment direction enum | `(product_id,axis,value) u`, `sku u p not null` |
| `used_items` · P/O · `UsedItem` | `seller_id uuid FK accounts`, `slug text u`, `title text`, `description text`, `category_id uuid FK product_categories`, `condition_grade E(condition_grade)`, `known_faults text[]`, `price_kobo K`, `negotiable bool`, `city_id uuid FK cities`, `area_id uuid FK areas`, `status E(listing_status)`, `deleted_at`, D | `(city_id,category_id,status)`, search GIN, title trigram |
| `used_item_images` · P/O · used gallery | `used_item_id uuid FK used_items`, `storage_path text u`, `alt text`, `sort_order int` | `(used_item_id,sort_order) u` |
| `offers` · T · used offers | `used_item_id uuid FK used_items`, `buyer_id uuid FK accounts`, `seller_id uuid FK accounts`, `amount_kobo K`, `status E(offer_status)`, `expires_at timestamptz`, `parent_offer_id uuid? FK offers`, `idempotency_key text`; buyer != seller | `(buyer_id,idempotency_key) u`, `(used_item_id,status)` |
| `orders` · T · `Order`, `OrderDetail`, `SellerOrder` | `buyer_id uuid FK accounts`, `store_id uuid? FK stores`, `seller_id uuid FK accounts`, `reference text u`, `status E(order_status)`, `subtotal_kobo K`, `delivery_fee_kobo K`, `service_fee_kobo K`, `total_kobo K`, `address_id uuid? FK addresses`, `delivery_note text?`, `idempotency_key text`, `deleted_at`; total from lines/fee trigger | `(buyer_id,idempotency_key) u`, `(seller_id,status,created_at desc)`, `(buyer_id,created_at desc)` |
| `order_items` · T · `OrderItem`, `SellerOrderLine` | `order_id uuid FK orders`, `product_id uuid? FK products`, `used_item_id uuid? FK used_items`, `name_snapshot text`, `quantity int check >0`, `unit_price_kobo K`, `line_total_kobo K`; exactly one item FK, computed line total | `(order_id,product_id,used_item_id)` |
| `order_events` · T/X · timeline | `order_id uuid FK orders`, `from_status E(order_status)?`, `to_status E(order_status)`, `actor_id uuid? FK accounts`, `note text?` | `(order_id,created_at,id)` |
| `item_requests` · T · product enquiry | `listing_kind E(listing_kind)`, `product_id uuid? FK products`, `used_item_id uuid? FK used_items`, `customer_id uuid FK accounts`, `message text`, `status E(enquiry_status)`; exactly one target | `(customer_id,created_at desc)`, `(status,created_at)` |
| `service_requests` · O/invited provider · `ServiceRequest`, `RequestDetail`, `Lead` | `customer_id uuid FK accounts`, `category_id uuid FK service_categories`, `title text`, `description text`, `area_id uuid FK areas`, `budget_min_kobo K`, `budget_max_kobo K`, `preferred_window tstzrange?`, `status E(request_status)`, `idempotency_key text`, `deleted_at`; max >= min | `(customer_id,idempotency_key) u`, `(area_id,category_id,status)`, search GIN |
| `request_private` · O/T after booking · request address | `request_id uuid FK service_requests u`, `address_id uuid? FK addresses`, `exact_point geography(Point,4326)?`, `contact_phone text?` | `exact_point s` |
| `request_images` · O/invited provider · request photos | `request_id uuid FK service_requests`, `storage_path text u`, `sort_order int` | `(request_id,sort_order) u` |
| `request_invitations` · customer/invited provider · `Lead` | `request_id uuid FK service_requests`, `professional_id uuid FK professional_profiles`, `status E(lead_status)`, `expires_at timestamptz`, `decline_reason text?` | `(request_id,professional_id) u`, `(professional_id,status,created_at desc)` |
| `quotations` · T · `Quote`, `QuoteComparison`, `QuoteDraft` | `request_id uuid FK service_requests`, `professional_id uuid FK professional_profiles`, `message text`, `labour_kobo K`, `visit_fee_kobo K`, `transport_kobo K`, `total_kobo K`, `deposit_kobo K`, `valid_until timestamptz`, `status E(quote_status)`, `idempotency_key text`; deposit <= half total | `(professional_id,idempotency_key) u`, `(request_id,status,created_at desc)` |
| `quotation_items` · T · `QuoteLine` | `quotation_id uuid FK quotations`, `label text`, `quantity int check >0`, `unit_price_kobo K`, `line_total_kobo K`, `sort_order int`; computed line total | `(quotation_id,sort_order) u` |
| `bookings` · T · `Booking`, `BookingDetail`, `ProBooking` | `request_id uuid FK service_requests`, `quotation_id uuid FK quotations u`, `customer_id uuid FK accounts`, `professional_id uuid FK professional_profiles`, `reference text u`, `slot tstzrange`, `status E(booking_status)`, `amount_kobo K`, `deposit_kobo K`, `address_id uuid FK addresses`, `idempotency_key text`, `deleted_at` | `(customer_id,idempotency_key) u`, `(professional_id,slot) s p active`, `(customer_id,created_at desc)` |
| `booking_events` · T/X · booking timeline | `booking_id uuid FK bookings`, `from_status E(booking_status)?`, `to_status E(booking_status)`, `actor_id uuid? FK accounts`, `note text?`, `shared_location bool`, `after_photo_path text?` | `(booking_id,created_at,id)` |
| `rental_items` · P/O · `RentalItem`, `ManagedRental` | `owner_id uuid FK accounts`, `slug text u`, `name text`, `description text`, `category E(rental_category)`, `city_id uuid FK cities`, `area_id uuid FK areas`, `daily_kobo K`, `hourly_kobo bigint? check >=0`, `weekly_kobo bigint? check >=0`, `deposit_kobo K`, `late_fee_kobo K`, `replacement_kobo K`, `status E(listing_status)`, `deleted_at`, D | `(city_id,category,status)`, search GIN |
| `rental_private` · O/T active · handover location | `rental_item_id uuid FK rental_items u`, `exact_point geography(Point,4326)?`, `handover_address text?`, `phone_e164 text?` | `exact_point s` |
| `rental_terms` · P/O · rules | `rental_item_id uuid FK rental_items`, `version int check >0`, `rules text`, `damage_policy text`, `min_days int`, `max_days int`, `effective_at timestamptz` | `(rental_item_id,version) u` |
| `rental_calendar_blocks` · O · `CalendarBlock` | `rental_item_id uuid FK rental_items`, `slot tstzrange`, `label text`, `deleted_at`; nonempty slot | `(rental_item_id,slot) s` |
| `rental_bookings` · T · `RentalRequest`, `ActiveRental` | `rental_item_id uuid FK rental_items`, `renter_id uuid FK accounts`, `owner_id uuid FK accounts`, `slot tstzrange`, `status E(rental_status)`, `fee_kobo K`, `deposit_kobo K`, `total_kobo K`, `terms_id uuid FK rental_terms`, `idempotency_key text`, `expires_at timestamptz`; exclusion on active overlapping slots | `(renter_id,idempotency_key) u`, `(rental_item_id,slot) s exclusion`, `(owner_id,status,created_at desc)` |
| `rental_events` · T/X · rental timeline | `rental_booking_id uuid FK rental_bookings`, `from_status E(rental_status)?`, `to_status E(rental_status)`, `actor_id uuid? FK accounts`, `note text?` | `(rental_booking_id,created_at,id)` |
| `handover_evidence` · T/S · `RentalEvidence` | `rental_booking_id uuid FK rental_bookings`, `phase E(evidence_phase)`, `uploader_id uuid FK accounts`, `storage_path text u`, `note text?`, `checklist jsonb?`, `sealed_at timestamptz?`; no update/delete after seal | `(rental_booking_id,phase,created_at)` |
| `deposit_claims` · T/S · `DepositClaim` | `rental_booking_id uuid FK rental_bookings u`, `owner_id uuid FK accounts`, `status E(claim_status)`, `note text`, `claimed_kobo K`, `refund_kobo K`; claim <= deposit | `(status,created_at)` |
| `deposit_claim_lines` · T/S · `DepositClaimLine` | `claim_id uuid FK deposit_claims`, `label text`, `amount_kobo K`, `sort_order int` | `(claim_id,sort_order) u` |
| `spaces` · P/O · `Space`, `ManagedSpace` | `owner_id uuid FK accounts`, `slug text u`, `name text`, `type E(space_type)`, `description text`, `city_id uuid FK cities`, `area_id uuid FK areas`, `capacity int check >0`, `price_unit E(space_price_unit)`, `price_kobo K`, `cleaning_fee_kobo K`, `caution_kobo K`, `min_stay int`, `cancellation E(cancellation_policy)`, `instant_book bool`, `status E(listing_status)`, `deleted_at`, D | `(city_id,type,status)`, search GIN |
| `space_private` · O/T active · venue address | `space_id uuid FK spaces u`, `exact_point geography(Point,4326)?`, `address text`, `contact_phone text?` | `exact_point s` |
| `space_images` · P/O · space gallery | `space_id uuid FK spaces`, `storage_path text u`, `alt text`, `sort_order int` | `(space_id,sort_order) u` |
| `space_amenities` · P/O · space features | `space_id uuid FK spaces`, `code text`, `label text` | `(space_id,code) u` |
| `space_days` · P/O · `SpaceDay` | `space_id uuid FK spaces`, `day date`, `override_price_kobo bigint? check >=0`, `blocked bool`, `reservation_id uuid? FK space_bookings`; booking state derived from reservation | `(space_id,day) u` |
| `space_bookings` · T · `SpaceReservation` | `space_id uuid FK spaces`, `guest_id uuid FK accounts`, `owner_id uuid FK accounts`, `slot tstzrange`, `guests int check >0`, `status E(space_booking_status)`, `fee_kobo K`, `caution_kobo K`, `total_kobo K`, `idempotency_key text`, `deleted_at`; exclusion on active overlapping slots | `(guest_id,idempotency_key) u`, `(space_id,slot) s exclusion`, `(owner_id,status,created_at desc)` |
| `space_events` · T/X · reservation timeline | `space_booking_id uuid FK space_bookings`, `from_status E(space_booking_status)?`, `to_status E(space_booking_status)`, `actor_id uuid? FK accounts`, `note text?` | `(space_booking_id,created_at,id)` |
| `space_enquiries` · T · `SpaceEnquiry` | `space_id uuid FK spaces`, `sender_id uuid FK accounts`, `message text`, `requested_slot tstzrange?`, `guests int?`, `status E(enquiry_status)` | `(space_id,status,created_at desc)` |
| `places` · P/O claimant/S · `Place`, `ClaimedPlace`, `AdminPlace` | `slug text u`, `name text`, `category text`, `city_id uuid FK cities`, `area_id uuid FK areas`, `public_point geography(Point,4326)?`, `description text`, `status E(listing_status)`, `claimed_by uuid? FK accounts`, `deleted_at`, D | `public_point s`, `(city_id,category,status)`, name trigram |
| `place_photos` · P/O/S · place gallery | `place_id uuid FK places`, `storage_path text u`, `alt text`, `sort_order int` | `(place_id,sort_order) u` |
| `place_hours` · P/O/S · `BusinessHours` | `place_id uuid FK places`, `weekday smallint check 0..6`, `opens time?`, `closes time?`, `closed bool`; valid interval | `(place_id,weekday) u` |
| `place_special_days` · P/O/S · `BusinessSpecialDay` | `place_id uuid FK places`, `day date`, `opens time?`, `closes time?`, `closed bool` | `(place_id,day) u` |
| `place_menu_sections` · P/O/S · `MenuSection` | `place_id uuid FK places`, `title text`, `items jsonb` size capped, `sort_order int` | `(place_id,sort_order) u` |
| `place_reviews` · P/O · `VisitorReview` | `place_id uuid FK places`, `author_id uuid FK accounts`, `rating smallint check 1..5`, `body text`, `deleted_at` | `(place_id,created_at desc)`, `(author_id,created_at desc)` |
| `place_edit_suggestions` · O/S · suggestion receipt | `place_id uuid FK places`, `suggested_by uuid? FK accounts`, `note text`, `status E(moderation_status)` | `(status,created_at)` |

### Money, Pay and trust

| Table · access · serves | Columns and constraints | Additional indexes |
| --- | --- | --- |
| `bill_services` · P · `BillProduct`, `DataPlan` | `provider_code text`, `product_code text`, `category E(bill_category)`, `name text`, `description text`, `fixed_amount_kobo bigint? check >=0`, `validity_days int?`, `active bool`, `synced_at timestamptz`, D | `(provider_code,product_code) u`, `(category,active,name)` |
| `bill_purchases` · O/X, Finance audited · `BillPurchase`, `PayReceipt`, `PayTransaction` | `account_id uuid FK accounts`, `bill_service_id uuid FK bill_services`, `payment_id uuid? FK payments`, `reference text u`, `provider_request_id text u`, `target_encrypted bytea`, `target_masked text`, `amount_kobo K`, `fee_kobo K`, `total_kobo K`, `status E(bill_status)`, `token_encrypted bytea?`, `completed_at timestamptz?`, `idempotency_key text`; total server computed | `(account_id,idempotency_key) u`, `(account_id,created_at desc)`, `(status,created_at)` |
| `beneficiaries` · O · `Beneficiary` | `account_id uuid FK accounts`, `label text`, `target_encrypted bytea`, `target_masked text`, `provider_code text`, `category E(bill_category)`, `last_used_at timestamptz?`, `deleted_at` | `(account_id,last_used_at desc)` |
| `scheduled_topups` · O/X · `Schedule` | `account_id uuid FK accounts`, `beneficiary_id uuid FK beneficiaries`, `bill_service_id uuid FK bill_services`, `amount_kobo K`, `cadence E(schedule_cadence)`, `next_run_at timestamptz`, `active bool`, `idempotency_scope text` | `(active,next_run_at)` |
| `vtpass_reconciliation` · S/X · `ReconciliationRow` | `bill_purchase_id uuid FK bill_purchases`, `provider_reference text`, `provider_status text`, `amount_kobo K`, `matched bool`, `checked_at timestamptz`, `reason text?` | `(matched,checked_at)`, `provider_reference u` |
| `payments` · T own transaction/X, Finance audited · `AdminPayment`, payment status | `payer_id uuid FK accounts`, `subject_kind E(payment_subject)`, `subject_id uuid` with validated typed association, `reference text u`, `provider_reference text? u`, `amount_kobo K`, `fee_kobo K`, `total_kobo K`, `currency char(3) check NGN`, `status E(payment_status)`, `idempotency_key text`, `confirmed_at timestamptz?`, `reversed_at timestamptz?` | `(payer_id,idempotency_key) u`, `(subject_kind,subject_id)`, `(status,created_at)` |
| `payment_events` · T limited/X, Finance audited · payment timeline | `payment_id uuid FK payments`, `provider_event_id text? u`, `kind text`, `from_status E(payment_status)?`, `to_status E(payment_status)`, `amount_kobo K`, `payload_digest bytea`, `reason text?`; append-only | `(payment_id,created_at,id)` |
| `refunds` · O/X, Finance audited · `RefundRequest` | `payment_id uuid FK payments`, `requested_by uuid? FK accounts`, `approved_by uuid? FK accounts`, `provider_reference text? u`, `amount_kobo K`, `status E(refund_status)`, `reason text`, `idempotency_key text`; locked sum of successful+pending refunds <= captured payment | `(payment_id,idempotency_key) u`, `(status,created_at)` |
| `settlements` · payee/X, Finance audited · `Payout`, `EarningsSummary` | `payment_id uuid FK payments`, `payee_id uuid FK accounts`, `payout_account_id uuid FK payout_accounts`, `amount_kobo K`, `fee_kobo K`, `status E(settlement_status)`, `provider_reference text? u`, `idempotency_key text`, `hold_until timestamptz?` | `(payee_id,idempotency_key) u`, `(status,hold_until)`, `(payee_id,created_at desc)` |
| `payout_accounts` · O/S limited · `PayoutAccount` | `owner_id uuid FK accounts`, `bank_code text`, `account_last4 char(4)`, `account_ciphertext bytea`, `resolved_name text`, `provider_recipient_code text?`, `verified_at timestamptz?`, `hold_until timestamptz?`, `deleted_at`; no public bank data | `(owner_id) p active` |
| `plans` · P/S write · `PlanTier`, `AdminPlan` | `tier E(plan_tier) u`, `price_kobo K`, `period E(billing_period)`, `limits jsonb` validated by key, `active bool`, `effective_at timestamptz` | `(active,tier)` |
| `subscriptions` · O/X · `PlanState` | `owner_id uuid FK accounts`, `plan_id uuid FK plans`, `payment_id uuid? FK payments`, `status E(subscription_status)`, `starts_at timestamptz`, `ends_at timestamptz`, `renew_at timestamptz?`, `idempotency_key text` | `(owner_id,idempotency_key) u`, `(owner_id,status,ends_at)` |
| `subscription_entitlements` · O/X · `PlanUsageBar` | `subscription_id uuid FK subscriptions`, `key E(entitlement_key)`, `limit_count int check >=0`, `used_count int check >=0`, `window_start timestamptz`, `window_end timestamptz`; usage changed only in same transaction as action | `(subscription_id,key,window_start) u` |
| `promotions` · P/O/S · `PromotionSubmission`, `Deal` | `owner_id uuid FK accounts`, `subject_kind E(listing_kind)`, `subject_id uuid`, `starts_at timestamptz`, `ends_at timestamptz`, `status E(promotion_status)`, `payment_id uuid? FK payments`, `placement text` | `(status,starts_at,ends_at)`, `(owner_id,created_at desc)` |
| `idempotency_keys` · X · all purchase/booking/order RPCs | `actor_id uuid? FK accounts`, `scope text`, `key text`, `request_hash bytea`, `result_table text`, `result_id uuid?`, `expires_at timestamptz`; same key with different hash errors | `(actor_id,scope,key) u`, `expires_at` |
| `webhook_events` · X · Paystack/VTpass intake | `provider E(webhook_provider)`, `provider_event_id text`, `received_at timestamptz`, `signature_valid bool`, `payload_hash bytea`, `raw_payload jsonb?`, `processed_at timestamptz?`, `failure_code text?`; no client read | `(provider,provider_event_id) u`, `(processed_at,received_at)` |
| `payment_reconciliation` · S/X · `ReconciliationRow` | `payment_id uuid FK payments`, `provider_reference text`, `expected_kobo K`, `observed_kobo K`, `matched bool`, `checked_at timestamptz`, `reason text?` | `(matched,checked_at)`, `payment_id u` |
| `reviews` · P/O after eligible transaction · `Review`, `SellerReview` | `author_id uuid FK accounts`, `subject_kind E(review_subject)`, `subject_id uuid`, `transaction_kind E(transaction_kind)`, `transaction_id uuid`, `rating smallint check 1..5`, `body text`, `status E(review_status)`, `deleted_at`; one review per completed transaction per author | `(author_id,transaction_kind,transaction_id) u`, `(subject_kind,subject_id,status,created_at desc)` |
| `review_responses` · P/O subject · `ReviewReplyState` | `review_id uuid FK reviews u`, `responder_id uuid FK accounts`, `body text`, `deleted_at` | `review_id u` |
| `review_reports` · O/S · `ReportedReview` | `review_id uuid FK reviews`, `reporter_id uuid FK accounts`, `reason text`, `status E(moderation_status)`, `decision_reason text?` | `(review_id,reporter_id) u`, `(status,created_at)` |
| `integrity_scores` · P safe score/O/S · `IntegrityBreakdown`, `IntegritySummary` | `subject_id uuid FK accounts u`, `score smallint check 0..100`, `components jsonb` validated by scorer version, `calculated_at timestamptz`, `model_version int` | `(score desc,subject_id)` |
| `integrity_events` · O/S/X · `IntegrityEvent` | `subject_id uuid FK accounts`, `source_kind E(integrity_source)`, `source_id uuid`, `delta smallint`, `reason text`, `actor_id uuid? FK accounts`, `effective_at timestamptz`; append-only, unique source | `(source_kind,source_id,subject_id) u`, `(subject_id,created_at desc)` |
| `fraud_flags` · S/X · `FraudReport` | `subject_id uuid FK accounts`, `case_id uuid? FK disputes`, `rule_code text`, `severity E(flag_severity)`, `status E(flag_status)`, `reason text` | `(subject_id,status)`, `(severity,status,created_at)` |
| `points_ledger` · O/X · `PointsEntry`, `PointsSummary` | `account_id uuid FK accounts`, `source_kind text`, `source_id uuid`, `delta_points int`, `reason text`, `expires_at timestamptz?`; append-only, one source award | `(account_id,source_kind,source_id) u`, `(account_id,created_at desc)` |
| `referrals` · O/X · `Referral` | `referrer_id uuid FK accounts`, `referred_id uuid? FK accounts u`, `code text u`, `status E(referral_status)`, `qualified_at timestamptz?`; no self-referral | `(referrer_id,created_at desc)` |

### Messaging, resolution, engagement and operations

| Table · access · serves | Columns and constraints | Additional indexes |
| --- | --- | --- |
| `conversations` · T · `Conversation` | `context_kind E(conversation_context)`, `context_id uuid`, `created_by uuid FK accounts`, `last_message_at timestamptz?`, `status E(conversation_status)` | `(context_kind,context_id)`, `(last_message_at desc)` |
| `conversation_members` · T · membership/unread | `conversation_id uuid FK conversations`, `account_id uuid FK accounts`, `last_read_at timestamptz?`, `muted bool`, `left_at timestamptz?` | `(conversation_id,account_id) u`, `(account_id,last_read_at)` |
| `messages` · T · `Message`, `MessageCard` | `conversation_id uuid FK conversations`, `sender_id uuid FK accounts`, `kind E(message_kind)`, `body text?`, `status E(message_status)`, `duration_seconds int?`, `deleted_at`; sender must be member | `(conversation_id,created_at,id)`, `(sender_id,created_at desc)` |
| `message_attachments` · T · `MessageAttachment` | `message_id uuid FK messages`, `storage_path text u`, `mime text`, `size_bytes bigint check >=0`, `duration_seconds int?` | `(message_id,created_at)` |
| `message_reports` · O/S · report | `message_id uuid FK messages`, `reporter_id uuid FK accounts`, `reason text`, `status E(moderation_status)` | `(status,created_at)` |
| `calls` · T · incoming call card | `conversation_id uuid FK conversations`, `caller_id uuid FK accounts`, `callee_id uuid FK accounts`, `status E(call_status)`, `started_at timestamptz?`, `ended_at timestamptz?`; LiveKit token external | `(callee_id,status,created_at desc)` |
| `disputes` · T/S · `Dispute`, `DisputeCase` | `reference text u`, `subject_kind E(transaction_kind)`, `subject_id uuid` validated against typed link, `claimant_id uuid FK accounts`, `respondent_id uuid FK accounts`, `issue E(dispute_issue)`, `desired_outcome E(dispute_outcome)`, `status E(dispute_status)`, `assigned_to uuid? FK accounts`, `response_due_at timestamptz`, `decision_due_at timestamptz`, `deleted_at`; parties distinct | `(claimant_id,created_at desc)`, `(respondent_id,status)`, `(status,decision_due_at)` |
| `dispute_evidence` · T/S audited · evidence DTO | `dispute_id uuid FK disputes`, `uploader_id uuid FK accounts`, `storage_path text u`, `kind E(evidence_kind)`, `sealed_at timestamptz`, `retention_due_at timestamptz`; immutable on seal | `(dispute_id,created_at)`, `retention_due_at` |
| `dispute_responses` · T/S · case statements | `dispute_id uuid FK disputes`, `author_id uuid FK accounts`, `body text check 30..2000`, `visible_to_parties bool`, `deleted_at` | `(dispute_id,created_at,id)` |
| `dispute_decisions` · T/S/X · decision DTO | `dispute_id uuid FK disputes`, `officer_id uuid FK accounts`, `outcome E(dispute_outcome)`, `amount_kobo K`, `reason text`, `decided_at timestamptz`; immutable | `(dispute_id,decided_at desc)` |
| `appeals` · T/S · appeal DTO | `dispute_id uuid FK disputes u`, `appellant_id uuid FK accounts`, `reviewer_id uuid? FK accounts`, `body text`, `status E(appeal_status)`, `decided_at timestamptz?`; reviewer differs from original officer | `(status,created_at)` |
| `support_cases` · O/S · `Ticket`, `SupportTicket` | `requester_id uuid? FK accounts`, `reference text u`, `subject text`, `category E(ticket_category)`, `channel E(ticket_channel)`, `priority E(ticket_priority)`, `status E(ticket_status)`, `assigned_to uuid? FK accounts`, `sla_due_at timestamptz`, `closed_at timestamptz?` | `(status,sla_due_at)`, `(requester_id,created_at desc)` |
| `support_messages` · O/S · ticket replies and notes | `case_id uuid FK support_cases`, `author_id uuid? FK accounts`, `body text`, `internal bool`, `attachment_path text?` | `(case_id,created_at,id)` |
| `help_articles` · P/S · help search | `slug text u`, `title text`, `body text`, `category text`, `published bool`, `updated_by uuid? FK accounts` | title trigram, search GIN |
| `moderation_reports` · O/S · `FraudReport` | `reporter_id uuid? FK accounts`, `subject_kind E(moderation_subject)`, `subject_id uuid`, `reason text`, `status E(moderation_status)`, `city_id uuid? FK cities` | `(status,created_at)`, `(subject_kind,subject_id)` |
| `moderation_actions` · S/X · admin timeline | `report_id uuid FK moderation_reports`, `actor_id uuid FK accounts`, `action E(moderation_action)`, `reason text`, `before_row jsonb`, `after_row jsonb`; append-only | `(report_id,created_at)` |
| `saved_items` · O · saved listings | `account_id uuid FK accounts`, `listing_kind E(listing_kind)`, `listing_id uuid`, `deleted_at` | `(account_id,listing_kind,listing_id) u p live` |
| `saved_searches` · O · `SavedSearch` | `account_id uuid FK accounts`, `label text`, `query text`, `filters jsonb`, `last_result_count int`, `deleted_at` | `(account_id,created_at desc)` |
| `search_history` · O · recently viewed/search | `account_id uuid FK accounts`, `query text?`, `listing_kind E(listing_kind)?`, `listing_id uuid?`, `seen_at timestamptz`, `expires_at timestamptz` | `(account_id,seen_at desc)`, `expires_at` |
| `notifications` · O/X · `Notification` | `recipient_id uuid FK accounts`, `category E(notification_category)`, `kind E(notification_kind)`, `title text`, `body text`, `href text`, `read_at timestamptz?`, `expires_at timestamptz`, `source_kind text`, `source_id uuid` | `(recipient_id,read_at,created_at desc)`, `expires_at` |
| `notification_preferences` · O · `NotificationPreferences` | `account_id uuid FK accounts`, `category E(notification_category)`, `channel E(notification_channel)`, `enabled bool`, `quiet_start time?`, `quiet_end time?`; critical categories force enabled | `(account_id,category,channel) u` |
| `push_subscriptions` · O/X · push delivery | `account_id uuid FK accounts`, `endpoint_ciphertext bytea`, `endpoint_hash bytea u`, `p256dh_ciphertext bytea`, `auth_ciphertext bytea`, `last_success_at timestamptz?`, `disabled_at timestamptz?` | `(account_id,disabled_at)` |
| `deals` · P/O/S · `Deal`, `SellerDeal` | `merchant_kind E(deal_merchant)`, `merchant_id uuid`, `slug text u`, `title text`, `subtitle text`, `kind E(deal_kind)`, `minimum_spend_kobo bigint? check >=0`, `starts_at timestamptz`, `ends_at timestamptz`, `terms text`, `status E(promotion_status)`, `deleted_at`, D | `(status,starts_at,ends_at)`, `(merchant_kind,merchant_id)` |
| `community_posts` · P/O/S · `CommunityPost` | `author_id uuid FK accounts`, `area_id uuid FK areas`, `body text`, `status E(moderation_status)`, `deleted_at` | `(area_id,status,created_at desc)` |
| `light_status_votes` · P aggregate/O vote · engagement | `area_id uuid FK areas`, `account_id uuid FK accounts`, `state E(light_state)`, `observed_at timestamptz`, `expires_at timestamptz` | `(area_id,created_at desc)`, `(account_id,area_id,observed_at) u` |
| `market_prices` · P/S · engagement | `area_id uuid FK areas`, `item_code text`, `observed_price_kobo K`, `source text`, `observed_at timestamptz`, `verified bool` | `(area_id,item_code,observed_at desc)` |
| `events` · P/S · local events | `city_id uuid FK cities`, `slug text u`, `title text`, `starts_at timestamptz`, `ends_at timestamptz`, `place_id uuid? FK places`, `status E(listing_status)` | `(city_id,starts_at)` |
| `home_care_reminders` · O · reminders | `account_id uuid FK accounts`, `title text`, `due_at timestamptz`, `cadence E(reminder_cadence)`, `active bool` | `(active,due_at)` |
| `group_buys` · P/T · group buy | `organiser_id uuid FK accounts`, `product_id uuid FK products`, `target_qty int check >0`, `status E(group_buy_status)`, `expires_at timestamptz`, `unit_price_kobo K` | `(status,expires_at)` |
| `group_buy_members` · T · group participants | `group_buy_id uuid FK group_buys`, `account_id uuid FK accounts`, `quantity int check >0`, `payment_id uuid? FK payments` | `(group_buy_id,account_id) u` |
| `gigs` · P/T · local gigs | `poster_id uuid FK accounts`, `category_id uuid FK service_categories`, `title text`, `description text`, `budget_kobo K`, `area_id uuid FK areas`, `status E(gig_status)`, `deleted_at` | `(area_id,status,created_at desc)` |
| `agents` · S · `AgentRecord` | `account_id uuid FK accounts u`, `area_id uuid FK areas`, `status E(agent_status)`, `commission_rate_basis_points int check 0..10000` | `(area_id,status)` |
| `agent_commissions` · S/X · agent earnings | `agent_id uuid FK agents`, `payment_id uuid FK payments`, `amount_kobo K`, `status E(settlement_status)` | `(agent_id,payment_id) u` |
| `feature_flags` · S · `FeatureFlag` | `key text u`, `enabled bool`, `city_id uuid? FK cities`, `description text`, `updated_by uuid FK accounts` | `(key,city_id) u` |
| `app_config` · S/X · operational settings | `key text u`, `value jsonb`, `version int check >0`, `updated_by uuid? FK accounts` | `key u` |
| `analytics_events` · X · admin metrics | `account_id uuid? FK accounts`, `event_name text`, `occurred_at timestamptz`, `properties jsonb` size capped, `expires_at timestamptz` | `(occurred_at)`, `(event_name,occurred_at)` |
| `admin_usage_snapshots` · S/X · `FreeTierMetric`, dashboard | `snapshot_at timestamptz`, `db_bytes bigint check >=0`, `storage_bytes bigint check >=0`, `active_users int check >=0`, `provider_cost_kobo K` | `snapshot_at u` |
| `notification_outbox` · X · delivery jobs | `notification_id uuid FK notifications`, `channel E(notification_channel)`, `attempts int check >=0`, `available_at timestamptz`, `delivered_at timestamptz?`, `last_error text?` | `(delivered_at,available_at) p pending` |

## Status machines

The database enums use these canonical values. UI labels are projections. Every edge below is a row in an allowed-transitions table, with an actor class and, where needed, a guard (payment confirmed, deadline, evidence, verification, stock). A `system` actor means an audited service role job, never a browser. Terminal states have no outgoing edge except a documented appeal/reversal path. For compactness, comma-separated destinations in a cell mean **separate transition rows with the same actor**.

| Machine | From | To | Allowed actor / guard |
| --- | --- | --- | --- |
| request | draft | open | customer; submit and verified phone |
| request | open | quoted | system; first valid quote |
| request | open, quoted | selected | customer; accepts one live quote |
| request | selected | booked | system; verified payment/booking |
| request | booked | in_progress | provider; booking work started |
| request | in_progress | completed | customer or system after 72h |
| request | open, quoted, selected, booked | cancelled | customer or provider under cancellation rules |
| request | open, quoted | expired | system after seven days |
| request | booked, in_progress, completed | disputed | either party; linked case |
| request | disputed | resolved | Resolution officer; signed decision |
| quote | sent | accepted | request customer; one winning quote |
| quote | sent | declined | request customer or provider withdraws |
| quote | sent | expired | system at `valid_until` |
| booking | awaiting_provider | confirmed | provider |
| booking | awaiting_provider, confirmed | cancelled | either party; fee/refund rules |
| booking | confirmed | on_the_way | provider |
| booking | confirmed, arrived | no_show | counterparty after scheduled grace window |
| booking | on_the_way | arrived | provider |
| booking | arrived | work_started | provider |
| booking | work_started, correction_requested | work_completed | provider; after evidence if required |
| booking | work_completed | customer_confirmed | customer or system after 72h |
| booking | work_completed | correction_requested | customer |
| booking | work_completed, correction_requested, no_show | disputed | either party; case opened |
| booking | customer_confirmed | reviewed | system; eligible review submitted |
| booking | disputed | resolved | Resolution officer; decision applied |
| order | pending_payment | awaiting_seller | system; Paystack verified, stock reserved |
| order | awaiting_seller | confirmed | seller |
| order | awaiting_seller, confirmed | cancelled | buyer/seller/system under time rules |
| order | confirmed | preparing | seller |
| order | preparing | ready_for_pickup, sent | seller; fulfilment mode guard |
| order | ready_for_pickup | delivered | seller or buyer with handoff proof |
| order | sent | delivered | seller with delivery proof |
| order | delivered | customer_confirmed, disputed | buyer; confirmation or case |
| order | delivered | customer_confirmed | system after 48h if no dispute |
| order | cancelled | refunded | system; provider confirms refund |
| order | disputed | resolved | Resolution officer |
| rental | requested | approved, declined | owner within 12h |
| rental | requested | expired | system at deadline |
| rental | approved | paid, cancelled | system on verified payment; renter/owner by rules |
| rental | paid | handed_over | both parties have sealed evidence |
| rental | handed_over | active | system; both handover confirmations |
| rental | active | overdue, returned | system at due time; both parties on return |
| rental | overdue | returned | both parties |
| rental | returned | completed, deposit_claim | system full refund; owner itemised claim within 24h |
| rental | deposit_claim | completed, disputed | renter accepts or disputes within 72h |
| rental | disputed | resolved | Resolution officer |
| rental | approved, paid | cancelled | renter/owner under terms; refund workflow |
| space | requested | confirmed, cancelled | owner or system for instant-book after payment; guest/owner by rules |
| space | confirmed | checked_in, cancelled | guest/owner with guard |
| space | checked_in | checked_out | guest/owner |
| space | checked_out | completed, deposit_claim, disputed | system/owner/guest, respectively |
| space | deposit_claim | completed, disputed | guest/system or guest |
| space | disputed | resolved | Resolution officer |
| payment | created | pending, failed | payments Edge Function, Paystack init result |
| payment | pending | successful, failed, abandoned | verified webhook/requery; timeout job for abandoned |
| payment | successful | partially_refunded, refunded, reversed | verified refund/chargeback handler |
| payment | partially_refunded | partially_refunded, refunded, reversed | verified refund/chargeback handler; refund sum bound |
| bill | processing | pending_confirmation, successful, failed | verified VTpass response/requery |
| bill | pending_confirmation | successful, failed | verified VTpass requery |
| bill | failed | refunded | verified Paystack refund |
| dispute | open | awaiting_response | system after notifying respondent |
| dispute | awaiting_response | in_review | response received or 48h deadline job |
| dispute | in_review | resolved | Resolution officer with written outcome |
| dispute | resolved | appealed | either party once within seven days |
| dispute | appealed | resolved | different Resolution officer |
| refund | requested | approved, rejected | Finance or Super Admin; reason, limit check |
| refund | approved | processing | system; Paystack request accepted |
| refund | processing | succeeded, failed | verified Paystack response |
| settlement | scheduled | processing | system; hold elapsed, no dispute |
| settlement | processing | paid, failed | verified Paystack transfer |
| subscription | pending | active, failed | system; verified Paystack payment |
| subscription | active | past_due, cancelled, expired | system renewal failure; owner cancellation; period end |
| subscription | past_due | active, expired | system verified retry or grace expiry |
| offer | sent | accepted, countered, declined, expired | seller; seller; seller; deadline job |
| offer | countered | accepted, declined, expired | buyer; buyer; deadline job |

Additional status enums have the following edges; each row is likewise an allowed-transition row, and a `save*` repository method must not bypass it.

| Machine | From | To | Allowed actor / guard |
| --- | --- | --- | --- |
| account | pending | active | system after required phone verification |
| account | active | restricted, suspended, deleted | Moderator/Admin; Moderator/Admin; deletion job after grace |
| account | restricted | active, suspended | Moderator/Admin |
| account | suspended | active, banned | Admin/Super Admin; Admin/Super Admin |
| listing (product/used/store/pro/space/rental/place) | draft | under_review | owner submits |
| listing | under_review | active, rejected | Verification/Moderator by listing kind |
| listing | active | paused, reserved, sold, out_of_stock, suspended, removed | owner; system; system; inventory job; Moderator; Moderator |
| listing | paused, out_of_stock | active | owner with stock/verification guard |
| listing | reserved | active, sold | system release or verified checkout |
| listing | rejected | under_review | owner resubmits |
| listing | suspended | active, removed | Moderator/Admin with audit reason |
| listing | removed | active | Moderator/Admin with audit reason, if reversible |
| lead | new | quoted, declined, expired | provider quote; provider decline; deadline job |
| verification | pending | approved, rejected | Verification/Admin; documents and reason |
| claim | pending | needs_call, approved, rejected | Verification/City Manager/Admin |
| claim | needs_call | approved, rejected | Verification/City Manager/Admin after call |
| deposit claim | draft | submitted | owner; itemised sum <= deposit |
| review | visible | removed | Moderator/Admin with linked report |
| review | removed | visible | Moderator/Admin undo with audit |
| moderation report | new | investigating, actioned, dismissed | Moderator/Admin |
| moderation report | investigating | actioned, dismissed | Moderator/Admin |
| promotion | draft | submitted | merchant |
| promotion | submitted | approved, rejected | Moderator/Admin |
| promotion | approved | active, cancelled | system after payment/start; merchant/admin |
| promotion | active | expired, removed | system at end; Moderator/Admin |
| support | new | open | Support/Admin assignment |
| support | open | waiting_on_customer, resolved | Support/Admin |
| support | waiting_on_customer | open, resolved | customer reply; Support/Admin |
| support | resolved | open, closed | customer reopens in window; system after window |
| referral | invited | qualified, expired | system after qualifying purchase; deadline job |
| referral | invited | joined | system after referred account signup |
| referral | joined | first_booking | system after first verified completed booking |
| referral | first_booking | rewarded | system after fraud window and points ledger write |
| call | ringing | connected, missed, declined | callee; timeout; callee |
| call | connected | ended | either party/system |
| group buy | open | funded, expired, cancelled | system target+payment; deadline; organiser before funds |
| group buy | funded | fulfilled, refunded | system delivery or failure |
| gig | open | assigned, cancelled, expired | poster; poster; deadline |
| gig | assigned | completed, disputed | parties; either party |
| gig | disputed | resolved | Resolution officer |
| deal | scheduled | live, ended | system at start after approval; merchant/Admin cancels |
| deal | live | ended | system at end or Moderator/Admin removal |
| place publication | live | hidden | Moderator/Admin with audit reason |
| place publication | hidden | live | Moderator/Admin with audit reason |
| community post | visible | hidden | Moderator/Admin with audit reason |
| community post | hidden | visible | Moderator/Admin undo with audit reason |
| reported review | pending | kept, removed | Moderator/Admin; linked review state updated only for removed |
| refund request queue | pending | approved, rejected | Finance/Super Admin with reason; `refunds` lifecycle then continues |

`message_status` (`sending → sent → delivered → read`, with `sending/sent → failed`) is a **delivery projection** updated by the messaging service, not a client-editable message state. `space_days` status (`open`, `blocked`, `booked`) is derived from blocks and bookings, not independently writable. `InvoiceStatus` (`draft → sent → paid/void`) is an owner-issued document workflow; `paid` requires a linked verified payment. `PayoutStatus` mirrors `settlement_status`. Provider and store board statuses map to the canonical booking/order enum; they do not create second source-of-truth columns.

### Supporting tables needed by repository mutations

| Table · access · serves | Columns and constraints | Additional indexes |
| --- | --- | --- |
| `cart_items` · O · `CartItem` | `account_id uuid FK accounts`, exactly one of `product_id uuid? FK products`, `used_item_id uuid? FK used_items`, `rental_item_id uuid? FK rental_items`, `space_id uuid? FK spaces`; `quantity int check >0`, `starts_on date?`, `ends_on date?`, `deleted_at`; shown price is a read-time projection, never checkout authority | `(account_id,product_id,used_item_id,rental_item_id,space_id) p live`; separate partial unique per target kind |
| `invoices` · O/T recipient · `Invoice` | `issuer_id uuid FK accounts`, `recipient_id uuid? FK accounts`, `number text u`, `kind E(invoice_kind)`, `status E(invoice_status)`, `subtotal_kobo K`, `total_kobo K`, `issued_at timestamptz`, `due_at timestamptz?`, `payment_id uuid? FK payments`, `deleted_at` | `(issuer_id,created_at desc)`, `(recipient_id,created_at desc)` |
| `invoice_lines` · O/T · `InvoiceLine` | `invoice_id uuid FK invoices`, `label text`, `quantity int check >0`, `unit_price_kobo K`, `line_total_kobo K`, `sort_order int`; line total computed | `(invoice_id,sort_order) u` |
| `request_events` · O/invited provider/X · request timeline | `request_id uuid FK service_requests`, `from_status E(request_status)?`, `to_status E(request_status)`, `actor_id uuid? FK accounts`, `reason text?` | `(request_id,created_at,id)` |
| `quotation_events` · T/X · quote timeline | `quotation_id uuid FK quotations`, `from_status E(quote_status)?`, `to_status E(quote_status)`, `actor_id uuid? FK accounts`, `reason text?` | `(quotation_id,created_at,id)` |
| `offer_events` · T/X · offer timeline | `offer_id uuid FK offers`, `from_status E(offer_status)?`, `to_status E(offer_status)`, `actor_id uuid? FK accounts`, `reason text?` | `(offer_id,created_at,id)` |
| `dispute_events` · T/S/X · case timeline | `dispute_id uuid FK disputes`, `from_status E(dispute_status)?`, `to_status E(dispute_status)`, `actor_id uuid? FK accounts`, `reason text?` | `(dispute_id,created_at,id)` |
| `bill_purchase_events` · O/X, Finance audited · Pay timeline | `bill_purchase_id uuid FK bill_purchases`, `from_status E(bill_status)?`, `to_status E(bill_status)`, `provider_reference text?`, `reason text?` | `(bill_purchase_id,created_at,id)` |
| `subscription_events` · O/X · plan timeline | `subscription_id uuid FK subscriptions`, `from_status E(subscription_status)?`, `to_status E(subscription_status)`, `payment_id uuid? FK payments`, `reason text?` | `(subscription_id,created_at,id)` |
| `space_evidence` · T/S · check-in/out photos | `space_booking_id uuid FK space_bookings`, `uploader_id uuid FK accounts`, `phase E(evidence_phase)`, `storage_path text u`, `sealed_at timestamptz?`; immutable after seal | `(space_booking_id,phase,created_at)` |

All event tables are append-only and have no authenticated insert/update/delete policy. Order, booking, rental and space event tables above follow the same rule. A schema CI query must reject any public table without RLS, any money/status write grant to `authenticated`, and any event table with client write policy.

## Security-definer RPC catalogue

All write RPCs run with `search_path = ''`, resolve `auth.uid()` to an account, lock the subject row, compare expected version/current status, consult the relevant transitions table, write one event row and notification/outbox row in the same transaction, and return a JSON-safe DTO. Creation RPCs accept `idempotency_key`, persist a request hash and return the original result for exact repeats. A reused key with different input errors. Staff RPCs derive staff role/city from `staff_memberships`, never from `AdminActor` input; sensitive reads and every staff write call `log_audit` with a typed reason. The existing `app_private.has_role` and `app_private.is_staff` are retained; `can_access_case(uuid)` will be added there.

| RPC signature (schematic SQL types) | Purpose and caller |
| --- | --- |
| `app_private.has_role(staff_role)`, `app_private.is_staff()`, `app_private.can_access_case(uuid)` | Internal RLS helpers; authenticated DB role, not exposed PostgREST RPC |
| `public.distance_bucket(geography,geography)` | Round server-computed distance to 0.5 km; public read, never return exact point |
| `public.search_catalog(text,jsonb,geography?,int,text?)` | Ranked cursor search across safe listing views, cap 48; anon/authenticated |
| `public.list_professionals(jsonb,text?)`, `public.list_stores(jsonb,text?)`, `public.list_products(jsonb,text?)`, `public.list_rentals(jsonb,text?)`, `public.list_spaces(jsonb,text?)`, `public.list_places(jsonb,text?)` | Safe filtered cursor pages and totals; anon/authenticated |
| `public.create_service_request(jsonb,text)` | Validate draft, phone, category, budget and address; customer |
| `public.transition_request(uuid,request_status,text)` | Cancel/expire/advance request; party or system per edge |
| `public.send_quote(uuid,jsonb,text)` | Check invitation, plan quota, compute total from lines; provider |
| `public.transition_quote(uuid,quote_status,text)` | Decline/expire; party or system |
| `public.accept_quote(uuid,text)` | Lock request and quote, require payment authorization result, create booking once; customer/system coordinated with payments Edge Function |
| `public.create_booking(jsonb,text)`, `public.transition_booking(uuid,booking_status,text,jsonb)` | Direct booking and job progress; customer/provider/system by edge |
| `public.create_order(jsonb,text)`, `public.transition_order(uuid,order_status,text)` | Reprice from locked inventory, reserve stock, fulfilment; buyer/seller/system by edge |
| `public.create_rental_booking(jsonb,text)`, `public.transition_rental(uuid,rental_status,text)`, `public.seal_rental_evidence(uuid,evidence_phase,uuid[])` | Availability exclusion, approval, handover/return, evidence seal; parties/system |
| `public.create_space_booking(jsonb,text)`, `public.transition_space(uuid,space_booking_status,text)`, `public.seal_space_evidence(uuid,evidence_phase,uuid[])` | Availability exclusion, reservation lifecycle; parties/system |
| `public.create_offer(uuid,bigint,text)`, `public.transition_offer(uuid,offer_status,text)` | Used-item offers/counteroffers; buyer/seller |
| `public.open_dispute(transaction_kind,uuid,text,text,text[],text)`, `public.transition_dispute(uuid,dispute_status,text)`, `public.submit_dispute_response(uuid,text,uuid[])`, `public.appeal_dispute(uuid,text)` | Case creation freezes settlement, party response, appeal limits; parties/system/staff by edge |
| `public.record_dispute_decision(uuid,dispute_outcome,bigint,text)` | Resolution staff only; bounded money outcome, audit and linked score event |
| `public.submit_review(transaction_kind,uuid,smallint,text,text)` | One eligible review per transaction, points award through ledger; customer |
| `public.save_listing(listing_kind,jsonb)`, `public.transition_listing(listing_kind,uuid,listing_status,text)` | Owner edits safe columns, staff moderation separate; owner/staff |
| `public.adjust_stock(uuid,int,text)`, `public.import_products(jsonb,text)` | Store owner stock changes and bounded bulk import with row errors; owner |
| `public.create_invoice(jsonb,text)` | Server invoice number and totals from lines; owner |
| `public.set_payout_account(jsonb,text)` | Re-auth proof supplied to Edge Function; DB stores only verified recipient, 24h hold and audit; owner via Edge Function |
| `public.create_payment_intent(payment_subject,uuid,text)` | Load server price, compute fee, create unique reference; service role Edge Function only |
| `public.apply_payment_event(text,jsonb)`, `public.request_refund(uuid,bigint,text,text)`, `public.apply_refund_event(text,jsonb)`, `public.schedule_settlement(uuid,text)`, `public.apply_settlement_event(text,jsonb)` | Verified provider events, locked refund sums, settlement hold; service role only; Finance/Super Admin approval is separate audited RPC |
| `public.create_bill_purchase(uuid,text,bigint,text)`, `public.apply_bill_result(text,jsonb)`, `public.requery_bill(uuid)` | Snapshot product, server fee, idempotency, VTpass result, retry; service role only |
| `public.activate_subscription(uuid,text)`, `public.apply_subscription_payment(uuid,uuid)` | Verified renewal and entitlement window; service role only |
| `public.record_integrity_event(uuid,integrity_source,uuid,smallint,text)` | Linked decision only; service role after staff decision; never arbitrary client score edit |
| `public.log_audit(text,text,uuid,jsonb,jsonb,text)` | Existing append-only audit writer; service role and authorised staff RPC owners only |
| `public.staff_read_sensitive(text,uuid,text)`, `public.staff_action(text,uuid,jsonb,text)` | Typed dispatch, server permission matrix, city scope, mandatory audit; staff only; split into narrower RPCs in migrations rather than accept arbitrary SQL/table names |
| `public.request_account_deletion(text)`, `public.cancel_account_deletion()` | Check active blockers, 14-day grace; owner |
| `public.enqueue_notification(uuid,notification_kind,jsonb)` | Internal idempotent outbox writer; trusted RPCs/service role only |

Direct owner writes are permitted only for low-risk preference/content columns through narrow column grants plus RLS or dedicated RPCs: address, saved search, follow, cart, message, read marker, notification preference, onboarding draft, availability, portfolio ordering, calendar block, place edit suggestion and support reply. None of those grants includes status, money, trust or event columns. Auth sign-in, OTP, sessions and passkeys use Supabase Auth/Edge Functions; they are not reimplemented as database password/OTP tables.

The six public list/search functions and `distance_bucket` above should be **security invoker** over safe views when possible. If a query needs private points to calculate a distance, isolate that calculation in a narrowly granted definer function in `app_private` and expose only the rounded scalar in the outer invoker RPC. This avoids broadly exposed security-definer read functions and the Supabase security-advisor warning already found in B0.

## Storage buckets and access

| Bucket | Public read | Upload / delete | Limits and path rule |
| --- | --- | --- | --- |
| `listing-images` | Yes, only published object references are surfaced | Owner via signed upload URL; deletion only if no live transaction reference | image ≤8 MB before compression; `{owner_id}/{listing_id}/{uuid}`; strip EXIF |
| `portfolio` | Yes for active provider | Provider via signed upload URL | image ≤8 MB; `{provider_id}/{uuid}` |
| `store-images` | Yes for active store | Store owner via signed upload URL | image ≤8 MB; `{store_id}/{uuid}` |
| `place-photos` | Yes for active place | Claimed owner or catalog staff via signed upload URL | image ≤8 MB; `{place_id}/{uuid}` |
| `request-media` | No | Request customer; invited provider receives signed read URL until request closes | image ≤8 MB, voice note bounded; `{request_id}/{uuid}` |
| `verification-documents` | No | Case owner uploads; Verification staff reads only through reason-logged signed URL | document ≤10 MB; `{case_id}/{uuid}`; delete 90 days after decision |
| `dispute-evidence` | No | Case party uploads before evidence sealed; no party delete | image ≤8 MB, document ≤10 MB, video ≤30 MB/30 sec; `{case_id}/{uuid}`; 2-year retention |
| `chat-attachments` | No | Conversation member; signed read only for current members | same media limits; `{conversation_id}/{uuid}`; preserve if linked case |
| `handover-evidence` | No | Rental/space party during active handover/return; no delete after seal | same media limits; `{booking_id}/{phase}/{uuid}` |
| `support-attachments` | No | Ticket owner or assigned Support staff; signed read with case permission | same media limits; `{case_id}/{uuid}` |

Storage RLS denies direct arbitrary client writes; Edge Functions issue short-lived signed upload/read URLs after checking account, transaction state, media type/size and path ownership. Downloads of identity documents, payment evidence and case messages are audited with a typed reason. Orphan cleanup compares object paths against relational references before deletion. The database stores paths, MIME, byte count and content hash only.

## Realtime and notification delivery

Subscribe only to low-volume, owner/party-scoped projections, never `postgres_changes` on broad financial or staff tables. Use private Realtime Broadcast channels with server-authorised membership: `user:{account_id}` for notification count, payment/bill receipt status and own account events; `conversation:{id}` for new messages/read receipts; `transaction:{kind}:{id}` for booking/order/rental/space timeline; `case:{id}` for dispute updates; `workspace:{owner_id}` for leads and seller orders. A private channel authorisation function checks membership on every join. Payloads carry IDs and non-sensitive status summaries; clients refetch RLS-protected rows. Never broadcast phone numbers, exact points, tokens, bank details, document paths or raw provider payloads. Public catalogue updates use cache revalidation rather than fan-out broadcasts. Presence/typing are ephemeral and not stored. `notifications` and `notification_outbox` are committed atomically with a state transition; pgmq/Edge Function workers deliver Web Push/email/SMS with retries and dead-letter handling.

## Retention and free-plan budget

Use `pg_cron` to enqueue small, bounded cleanup batches and `pgmq` workers for external deletion. Daily: expire idempotency keys after their domain safety window (at least 30 days for Pay/booking/order/bills; never before reconciliation), delete read notifications after 90 days, prune search/view history at 90 days, expire abandoned cart/onboarding drafts, revoke dead push subscriptions, and prune stale presence. Daily: strip `webhook_events.raw_payload` after 30 days while retaining provider event ID/hash and parsed financial facts for six years. Weekly: archive analytics to R2/PostHog and remove DB rows after 90 days (PRD's 13-month analytics requirement is met in the external archive), compact message metadata older than two years unless case-linked, and delete orphan Storage objects after a quarantine window. Daily: delete verification documents 90 days after decision, dispute evidence two years after closure, support messages/attachments two years after closure, subject to legal hold. Monthly: anonymise accounts 14 days after requested deletion when blockers close; preserve financial records, audit logs and legal-hold references for six years. `payments`, `refunds`, `settlements`, `bill_purchases` and `audit_logs` are not purged before six years; at 400 MB raise an upgrade alert, and never silently delete money/audit records to meet the 500 MB limit. Report table/index and Storage sizes in `admin_usage_snapshots`.

## Contract and PRD gaps to resolve before B2 implementation

| Gap | Proposed safe answer |
| --- | --- |
| Several shared Zod schemas require `is_demo: true`; live rows will be false. | Coordinate a shared-schema, seed, mock and query-hook change to `boolean` before real repository activation. Keep demo rows out of production views. |
| `BookingStatus`, `ProBookingStatus` and PRD booking states differ; same for `OrderStatus`/`StoreOrderStatus`, rentals, spaces and disputes. | Use the richer PRD state machine as the DB source of truth; map to existing UI DTO labels in repository adapters. Add missing UI states before real transactions go live. Never silently conflate `completed` with customer confirmation. |
| `BillProduct` omits PRD education products and providers; `PayReceipt` includes education. | Keep education disabled until provider contract and coordinated shared schema update. No enum value accepted in production without a fulfilment path. |
| `bills.purchase` accepts caller `amountKobo`, `feeKobo` and a simulation result; `acceptQuote` occurs after mock checkout reports success. | Treat them as display/demo inputs only. Real Edge Functions load product/quote price, compute fees, verify Paystack server-side, then call idempotent DB RPC. Remove `simulate` from production adapter. |
| No repository create-order/booking or checkout initiation method; cart is mock-local. | Add typed checkout intent methods in `packages/shared`, repository interfaces and hooks together when payments are implemented. Do not infer payment from cart contents. |
| No idempotency key parameter on current create/accept/purchase methods. | Add explicit opaque key to all required public commands and persist request hash server-side. Repository adapter may generate and retain a key across retries, but must not create a new key for the same pending attempt. |
| Admin mock takes `AdminActor` from caller; City Manager scope is currently UI-side; admin status `active/restricted/suspended/banned` differs from `profile_state`. | Ignore client actor fields; derive staff identity/city/MFA from Auth and `staff_memberships`; add a coordinated account-state mapping or enum expansion. Staff document/message reads require reason logging even if UI currently omits reason. |
| Existing `accounts` has `pending/active/suspended/deleted`, no `restricted/banned`; `staff_memberships.city` is free text. | Add a future migration with database enum/foreign key to `cities` and server permission matrix before admin writes; do not edit the deployed B0 migration. |
| PRD's held deposits, delayed payout, Paystack split and “protected payment” copy require legal review. | Until approved, use provider split payments or direct handover deposits; do not implement a custodial wallet or promise escrow. |
| `StoreProfile`, `Professional`, `RentalItem` and `Space` include coordinates/phone/address fields in public DTOs. | Public adapters return area-centroid or rounded distance only. Exact details come from party-only transaction detail queries during the active access window. |
| Product prices, quote lines, fees, points and score are calculated in mocks/TypeScript. | SQL computes immutable checkout snapshots, ledger sums and integrity scores. UI calculations remain estimates only. |
| Claim, dispute, verification, moderation and refund methods have inconsistent `reason` requirements. | Require a minimum 10-character reason for staff actions; sensitive reads too. Add fields in the coordinated frontend contract where absent. |
| `Invoice`, place menu, bank list, passkeys, LiveKit calls, SMS, Paystack and VTpass have UI methods but incomplete PRD persistence/API definitions. | Use the tables above for metadata; external operations are Edge Functions owned by the integration engineer. A database success state requires verified callback, never a client response. |
| `AuthRepo` expects `sign_up_token`, mock OTP challenges, passkey session methods and device-session revocation semantics that are not direct Supabase Auth DTOs. | Build a typed Auth adapter plus narrow Edge Functions for challenge/exchange and session metadata; keep OTP codes and refresh tokens in Supabase Auth, never application tables or browser storage. |
| AGENTS.md names `unauthorized` while `RepoErrorCode` currently uses `unauthorised`; list methods in AGENTS.md mention a separate cursor parameter while the actual interfaces put cursor in filters. | Treat the current TypeScript interface as the compile-time contract for B2, then reconcile the prose and error spelling in a coordinated contract edit before adapter rollout. |
| Search currently accepts counts, suggestions and filters whose ranking/cursor consistency is unspecified. | Define one server query with stable `(rank,id)` cursor and filter hash; 48-row cap, rate limit and no exact-point output. |
| `points_ledger` and financial records must survive account deletion, while `accounts.auth_user_id` currently has a restrictive FK. | Future deletion job pseudonymises profile/private data and retains a restricted tombstone account; only remove Auth user once FK/legal retention design is tested. |

## B2 build order and review gates

1. Reconcile shared enum/DTO conflicts and implement geography, roles, safe catalogue and private data boundaries.
2. Add requests/quotes/bookings and state/event tests, then orders/inventory and rental/space exclusion tests.
3. Add money ledger, idempotency, payment webhook intake, refunds and settlement constraints before any real checkout is enabled.
4. Add Pay, subscriptions, disputes/trust, messaging, notifications and admin RPCs in dependency order.
5. For each stage: `supabase db reset`, `supabase test db`, generated TS types, actor/concurrency tests, security advisor, and a staged smoke test. Local Docker/Podman is currently unavailable, so the standard local gate cannot be met until that runtime is installed. B1 made no schema change.

# B2 implementation note (2026-12-07)

The core migrations now add `profiles` (Auth UUID primary key), `profile_private`,
`staff_roles` (city UUID scope), `cities`, `areas`, `addresses`, `devices`,
`blocked_users`, `feature_flags`, and `app_config`. They retain the already
deployed B0 `accounts`, `account_private`, `staff_memberships`, and `audit_logs`
for compatibility. New Auth users receive both a B2 profile and a B0 account;
B2 staff RPCs use `staff_roles`. The B1 row descriptions for these domains
describe the target data shape, while these migrations are the implemented
column and access contract. `feature_flags` and `app_config` permit public
reads only for `is_public = true`; writes use audited Admin or Super Admin RPCs.
All seven seeded flags are disabled until their flows are complete. The
projection gaps with current shared types are recorded in `decisions.md`.

