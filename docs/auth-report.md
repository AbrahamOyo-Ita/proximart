# Auth, identity and role onboarding

What shipped, what is still open, and every place the mock becomes Supabase Auth.

## The shape of it

```
packages/shared/src/auth.ts            the contract: sessions, challenges, drafts, errors
apps/web/src/data/types.ts             AuthRepo + OnboardingRepo interfaces, wired into Repositories
apps/web/src/data/mock/auth.ts         the whole mock: accounts, codes, lockouts, banks, drafts
apps/web/src/features/auth/*           thin hooks; the only code that touches repositories.auth
apps/web/src/components/auth/*         one flow, three surfaces (sheet, /sign-in, /sign-up)
apps/web/src/components/onboarding/*   one stepper, six role configs
```

Everything above the repository is UI. Nothing in a component knows whether the
session came from localStorage or from Supabase.

## Surfaces

| Surface | Where | Behaviour |
| --- | --- | --- |
| Sheet | any gated action (`useRequireAuth`) | bottom sheet with drag-to-dismiss under 640px, 440px centred dialog above |
| Full page | `/sign-in`, `/sign-up` | split layout ≥1024px: form left, brand panel with three sample testimonials right |
| Security | `/account/security` | sessions, password, phone change, passkeys |

Both surfaces render the same `<AuthFlow>`; the tests drive the page version and
the e2e specs drive the sheet.

## Steps

Sign-up: method → phone | email → verify → about you → how will you use it → success.
Sign-in: method → phone | email (→ verify) | passkey, plus forgot-password (email → code → new password).

Rules held throughout: Back keeps every answer, Enter submits, focus moves to the
new heading, errors are live regions, progress is a thin bar, the success moment
has no confetti, and the pending action runs *before* any onboarding is offered.

## Unfinished, honestly

1. **Logo/cover crop.** Uploads are compressed to WebP (<150 KB) and previewed in
   their final frame, but there is no pinch/zoom crop step. The frame does the
   cropping for now.
2. **Drag-reorder** on portfolio photos uses HTML5 drag and drop plus "move
   earlier" buttons — no touch-drag reordering on phones yet.
3. **Resume prompt reads the repository draft**, not the IndexedDB copy. If
   localStorage is cleared but IndexedDB survives, the offline copy is written
   but not offered back. One `idb.get` in `OnboardingFlow` closes it.
4. **Passkeys are read-only.** Removing works; adding a new one needs the WebAuthn
   ceremony, which has no mock path. The screen says so instead of showing a
   button that does nothing.
5. **Business onboarding** is three steps (claim → proof → hours). Payout details
   for businesses reuse the professional step and are not in this flow yet.
6. **Vendor "fee per area"** is one fee for the seller's own area, not a matrix.
7. **The "3x more requests"** line on the professional finish screen is marked as
   a placeholder in the UI copy itself, not just here.
8. **e2e specs are not executed in this sandbox** (no browser binaries). They are
   written for CI; the unit and integration tests below do run.

## Tests

- `src/features/auth/__tests__/phone.test.ts` — normalisation, validation, E.164, display formatting.
- `src/stores/__tests__/auth-flow-store.test.ts` — back-navigation, draft retention, progress.
- `src/components/auth/__tests__/sign-up-flow.test.tsx` — the whole funnel against the mock:
  phone → code → about → uses → success, wrong code, failed SMS, "Change number".
- `e2e/auth.spec.ts` — visitor saves a professional, signs up by phone, lands back
  with the action completed; plus page sign-up, email sign-in, onboarding resume.

## Every place the mock becomes Supabase Auth

| # | File | What it does today | What replaces it |
| --- | --- | --- | --- |
| 1 | `data/index.ts` | `repositories.auth = mockAuthRepo` | `supabaseAuthRepo` — one line |
| 2 | `data/mock/auth.ts` → `startPhoneSignUp` / `startPhoneSignIn` | issues a fake challenge id | `supabase.auth.signInWithOtp({ phone })` |
| 3 | `verifyCode` / `verifySignInCode` | compares against `123456` | `supabase.auth.verifyOtp({ phone, token, type })` |
| 4 | `resendCode` | restarts a 30s timer | `supabase.auth.resend(...)`; the 30s countdown stays client-side |
| 5 | `startEmailSignUp` / `completeSignUp` | writes an account into localStorage | `supabase.auth.signUp()` then an `rpc('complete_signup')` for the profile row |
| 6 | `signInWithPassword` | compares a stored string | `supabase.auth.signInWithPassword()`; the 5-attempt lock message comes from the API error |
| 7 | `startGoogleSignUp` / `signInWithGoogle` | returns a canned session | `supabase.auth.signInWithOAuth({ provider: 'google' })` + `/auth/callback` route |
| 8 | `signInWithPasskey` / `listPasskeys` / `removePasskey` | fake summaries | `supabase.auth.signInWithWebAuthn()` (or a passkeys table); `isPasskeySupported` stays as is |
| 9 | `requestPasswordReset` / `verifyResetCode` / `resetPassword` | fake codes | `resetPasswordForEmail`, `verifyOtp({ type: 'recovery' })`, `updateUser({ password })` |
| 10 | `getSession` / `requireSession` (mock) | reads localStorage | `supabase.auth.getSession()`; `useSessionHydration` already calls it once at boot |
| 11 | `signOut` | clears localStorage keys | `supabase.auth.signOut({ scope })` |
| 12 | `listSessions` / `revokeSession` / `revokeOtherSessions` | seeded device list | a `user_sessions` table fed by auth hooks, or the GoTrue admin API |
| 13 | `changePassword` | compares a stored string | `supabase.auth.updateUser({ password })` |
| 14 | `startPhoneChange` / `confirmPhoneChange` | fake challenge | `supabase.auth.updateUser({ phone })` then `verifyOtp({ type: 'phone_change' })` |
| 15 | `AuthError` mapping (`asAuthError`) | maps mock codes | map Supabase error codes → the same sentences; no UI change |
| 16 | `onboarding.*` (`getDraft`, `saveDraft`, `completeDraft`, `discardDraft`) | localStorage | `onboarding_drafts` table, `upsert` on `(user_id, role)` |
| 17 | `checkStoreSlug`, `listBanks`, `resolveAccount`, `searchClaimablePlaces` | seeded arrays | `rpc('slug_available')`, Paystack `/bank` + `/bank/resolve`, a `places` full-text search |
| 18 | Photo compression (`features/onboarding/image.ts`) | client WebP under 150 KB | unchanged — then upload the blob to Supabase Storage instead of IndexedDB |

The UI never sees a token, an error code or a provider name: `AuthSession`,
`AuthChallenge` and `AuthError` are the only vocabulary it knows.

## Demo credentials

- Any email, any Nigerian mobile number, code `123456`.
- Seeded accounts: `ada@proximart.demo`, `emeka@proximart.demo` — password `Proximart123`.
- Failure paths: `fail@test.com` (email delivery), `08000000000` (SMS delivery).
