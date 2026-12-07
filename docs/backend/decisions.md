# Backend decisions

## 2026-12-07: staged schema rollout

The repository has no Supabase backend yet. Start with identity, staff and audit
boundaries. Domain transaction tables and RPCs are intentionally absent until
their complete invariants and tests can land together. The frontend remains on
typed mock repositories; no production persistence is implied.

Accounts contain only public profile fields. Contact details live in
`account_private`. Staff assignments are service-only and checked against the
database, never against a client-supplied claim. City Manager scope is stored
on each membership and must be checked by every later city-scoped staff RPC.
The initial migration exposes no client writes. Later RPCs must add the
authorised mutation path and append an audit entry in the same transaction.

`log_audit` is intentionally restricted to `service_role` for now. Later staff
security-definer RPCs must call it only after checking the relevant permission.
Direct authenticated execution would allow fabricated audit records.

The shared Zod schemas currently require `is_demo: true` for many entities.
That is incompatible with real rows. A coordinated frontend/shared-contract
change is required before switching `NEXT_PUBLIC_DATA_SOURCE` to Supabase;
this migration does not silently change those schemas.

The existing admin permission matrix allows Admin to issue refunds while the
backend task limits refund authority to Finance and Super Admin. The safer
backend rule will be Finance and Super Admin, pending product review.

## 2026-12-07: hosted project and verification

The Proximart project is `ybsrypcofwdgtzoocpoc` in the separate Thr3Creates
Supabase organisation (`ptlabahrdosljqnvenpd`), region `eu-west-1`. The
Abraham Oyo-Ita Supabase CLI login remains the default on this machine;
Proximart uses a separate macOS Keychain credential passed per command. The
database password is stored in Keychain, not in this repository.

The identity and staff migrations were applied to the hosted project. The local
Supabase stack cannot run because Docker or Podman is unavailable. The hosted
`supabase test db --remote` command also requires Docker for its runner. Its
pgTAP SQL was instead executed directly against the hosted database inside a
rolled-back transaction; 26 assertions passed across schema and actor RLS
checks. The full role-by-role and concurrency matrix is still required as the
domain tables and transition functions are added. TypeScript database types
were generated from the hosted `public` schema into
`packages/shared/src/database.types.ts`.

Supabase's security advisor initially flagged the authenticated staff helper
functions in the exposed `public` schema. A second migration moved them to
`app_private`, which is not exposed by PostgREST. The security advisor then
reported no warnings.

## B1 audit and planning decisions (2026-12-07)

- The existing Supabase project was already initialised. B1 changed no migration and made no hosted schema change. The CLI converted its local `config.jsonc` to `config.toml`; the converted TOML validates. Local Auth uses `http://localhost:3000`, no email confirmation, and phone OTP confirmation for the test number `+2348012345678` with code `123456`. This fixed test OTP is local-only configuration, not a production credential. Local password minimum is eight characters, matching the shared signup schema.
- The richer PRD transaction states are the proposed database enums. The shorter customer and seller statuses are repository projections until the shared contract is updated together with mocks and hooks. There will be one source of truth for each transaction, not separate customer and seller status columns.
- Address, exact location, phone, payout account, verification document and payment target data live in private tables or encrypted columns. Public listing rows expose area and safe metadata only. Public distance is server-computed and rounded to 0.5 km.
- B2 will treat the mock checkout, bill simulation and caller-supplied fee/total as demo-only. Production payment and bill status require verified Paystack/VTpass events. Refund authority is Finance and Super Admin; the broader Admin UI permission is a contract gap for review.
- Creation commands require an idempotency key and input hash. B2 must change repository method signatures that currently omit the key before real traffic uses them.
- Staff actor and city come from Auth plus database memberships, never from the `AdminActor` argument in mock methods. Sensitive reads and writes require an audit reason. The existing `staff_memberships.city` text will later become a city FK or checked enum; deployed migrations remain untouched.
- Avoid a stored customer wallet and custodial deposit claims until legal review. Launch money flows use Paystack verification and provider splits or direct handover deposits, with UI copy reflecting the actual protection model.
- The 500 MB limit does not justify deleting financial or audit records early. At 400 MB, alert and plan an upgrade; only ephemeral data is pruned or archived. Exact retention periods and schema inventory are in `schema-plan.md`.
- Local `supabase db reset` and `supabase test db` remain unavailable without Docker or Podman. That is a B2 gate, not a reason to claim the schema is tested locally. B1 itself is documentation and local configuration only.

## B2 core implementation decisions (2026-12-07)

- The deployed B0 `accounts`, `account_private`, `staff_memberships`, and `audit_logs` migrations remain unchanged. New Auth users also receive an `accounts` row so the existing audit FK works. The B2 `staff_roles` table is authoritative for new staff RPCs; B0 `staff_memberships` remains for legacy tests only and must be retired in a later migration. `log_audit` keeps its B0 signature but now resolves staff from `staff_roles`. The old `has_role(staff_role)` helper remains for compatibility; new code uses `has_staff_role` and the overloaded `has_role(marketplace_role)`.
- `profiles.id` equals `auth.users.id`, so it cannot have an independent UUID default. This is the required exception to the general UUID default rule. The Auth insert trigger creates `profiles`, `profile_private`, the baseline customer role, and the B0 compatibility `accounts` row. Existing users are backfilled. An Auth update trigger keeps private phone/email and `phone_verified_at` in sync. `public_profiles` is an intentionally fixed-column, security-barrier view that exposes only display name fields, avatar path, city, and area; its owner bypasses `profiles` owner-only RLS, so any new view column needs security review.
- Owners can update only the granted safe columns of `profiles`. `phone_verified_at` is copied from Auth at creation and remains service-controlled. `profile_private` is owner-readable and service-written. Date of birth is nullable and unused. An `agent` marketplace role cannot be self-granted because agent status implies platform vetting.
- `staff_roles` has no client write grant. A super admin grants a role through `grant_staff_role` with a reason, and the grant and audit entry share one transaction. The first super admin must be provisioned by a tightly controlled service-role operation after the person has a verified Auth account; there is no public bootstrap path. City managers can edit an existing city and its areas or create areas within their assigned city. Only Admin or Super Admin can create a city or change a feature flag or app config. All these writes are audited RPCs.
- `addresses`, `devices`, and `blocked_users` allow owner-only reads and narrow owner writes. The address count trigger locks the profile row to enforce the ten-address limit across concurrent inserts. Device trust is service-controlled. Blocking is symmetric for policy checks, though only the blocker sees their block list.
- The requested seven feature flags start `false`. Rentals, spaces, calling, and promotions are release 2. AI, business claims, and advanced verification have no complete backend or vendor integration yet, so enabling them would misrepresent readiness. `app_config` keys are private by default. No secrets belong in either table; secrets belong in Vault or Edge Function environment references.
- The seed contains approximate area centroids for discovery, not exact premises. `8-miles` requires area slugs to allow a leading digit. Public geography rows show only active cities and areas. City and area reads currently expose centroids, which are area-level approximations; private user points remain in owner-only tables.
- B2 was applied to the linked Proximart project. Local `supabase db reset` and `supabase test db` were attempted and failed because the local database service is unavailable. Hosted pgTAP files ran in rolled-back transactions; 73 new B2 assertions passed. Generated database types came from `--remote`. The shared domain contracts need coordinated mapping before the Supabase repository can replace mocks: `City` expects `currency`, `latitude`, and `longitude`; `Area` expects `city_slug` and non-null `blurb`; `AuthAccount` and `Profile` are assembled projections; `FeatureFlag` expects `rollout_percent` and a city array that B2 does not store. None of those domain types was silently changed.
