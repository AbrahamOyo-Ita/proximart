# Admin permissions

The admin console has one permission table. It lives in
`packages/shared/src/schemas/admin.ts` as `ADMIN_PERMISSIONS`, and the UI reads it
through `can(role, permission)`.

Two rules follow from it:

1. **The UI never offers an action a role cannot perform.** Links are not
   rendered, buttons are not rendered, and a direct URL is refused by
   `PermissionGate`. Nothing is greyed out "for discoverability" — a disabled
   button that can never be enabled is a lie about the product.
2. **Read and write are separate permissions.** Finance can see payments and
   refunds; Support can see the payment section at all only when it is relevant
   to a ticket, and never the refund decision. Integrity events are visible to
   Resolution and above but only writable from a linked decision.

## The matrix

40 permissions across eight staff roles. "Yes" means the role may
perform the action; "—" means the control does not exist for that role.

| Permission | Support | Verification | Moderator | Finance | Resolution | City Manager | Admin | Super Admin |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `dashboard.view` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| `users.view` | Yes | Yes | Yes | — | Yes | Yes | Yes | Yes |
| `users.restrict` | — | — | Yes | — | — | — | Yes | Yes |
| `users.suspend` | — | — | Yes | — | — | — | Yes | Yes |
| `users.reset_mfa` | Yes | — | — | — | — | — | Yes | Yes |
| `users.recommend_ban` | — | — | Yes | — | Yes | Yes | Yes | Yes |
| `users.ban` | — | — | — | — | — | — | Yes | Yes |
| `verification.view` | — | Yes | — | — | — | Yes | Yes | Yes |
| `verification.view_document` | — | Yes | — | — | — | — | Yes | Yes |
| `verification.decide` | — | Yes | — | — | — | — | Yes | Yes |
| `claims.decide` | — | Yes | — | — | — | Yes | Yes | Yes |
| `listings.view` | — | Yes | Yes | — | — | Yes | Yes | Yes |
| `listings.remove` | — | — | Yes | — | — | Yes | Yes | Yes |
| `listings.restore` | — | — | Yes | — | — | — | Yes | Yes |
| `transactions.view` | Yes | — | — | — | Yes | Yes | Yes | Yes |
| `transactions.force_state` | — | — | — | — | — | — | Yes | Yes |
| `payments.view` | — | — | — | Yes | — | — | Yes | Yes |
| `payments.refund` | — | — | — | Yes | — | — | — | Yes |
| `pay.view` | — | — | — | Yes | — | — | Yes | Yes |
| `pay.requery` | — | — | — | Yes | — | — | Yes | Yes |
| `pay.refund` | — | — | — | Yes | — | — | — | Yes |
| `reviews.decide` | — | — | Yes | — | — | — | Yes | Yes |
| `disputes.view` | — | — | — | — | Yes | Yes | Yes | Yes |
| `disputes.assign` | — | — | — | — | Yes | — | Yes | Yes |
| `disputes.view_messages` | — | — | — | — | Yes | — | Yes | Yes |
| `disputes.decide` | — | — | — | — | Yes | — | Yes | Yes |
| `reports.decide` | — | — | Yes | — | — | Yes | Yes | Yes |
| `support.reply` | Yes | — | — | — | — | — | Yes | Yes |
| `support.notes` | Yes | — | — | — | Yes | — | Yes | Yes |
| `catalog.edit` | — | — | — | — | — | — | Yes | Yes |
| `plans.edit` | — | — | — | — | — | — | Yes | Yes |
| `integrity.view` | — | — | — | — | Yes | — | Yes | Yes |
| `integrity.add_event` | — | — | — | — | Yes | — | Yes | Yes |
| `promotions.approve` | — | — | Yes | — | — | — | Yes | Yes |
| `community.moderate` | — | — | Yes | — | — | — | Yes | Yes |
| `agents.manage` | — | — | — | — | — | — | — | Yes |
| `flags.edit` | — | — | — | — | — | — | — | Yes |
| `free_tier.view` | — | — | — | — | — | — | Yes | Yes |
| `audit.view` | — | — | — | — | — | — | Yes | Yes |
| `export.csv` | — | — | — | Yes | — | Yes | Yes | Yes |

## Roles

| Role | Scope | What it is for |
| --- | --- | --- |
| Support | All cities | Ticket queue, user lookup, MFA resets, replies and internal notes. No money, no integrity, no audit. |
| Verification | All cities | Identity, business, category and payout checks. Can open documents (with a typed reason) and decide. |
| Moderator | All cities | Listings, reported reviews, fraud reports, community, promotions. Can restrict and suspend accounts. |
| Finance | All cities | Payments, refunds, Proximart Pay, reconciliation. The only role besides Super Admin that can move money back. |
| Resolution | All cities | The Resolution Centre: assignment, private messages (with a reason), outcomes, and linked integrity events. |
| City Manager | Own city only | The same queues for Calabar or Uyo, and no permanent bans. City scope is applied to every list request. |
| Admin | All cities | Everything except feature flags and agent management. Carries out permanent bans and reads audit logs. |
| Super Admin | All cities | Feature flags, agents, and the rest. Still cannot edit or delete an audit entry. |

A City Manager's city scope is enforced by the console, not just the label: the
list query is sent with `city=<their city>` and the city filter is fixed.

## Destructive actions

Every action that changes access, money, publication or a person's score goes
through `ActionDialog`:

- it names the exact record (name, id, amount) and states the consequence in the
  row it will change;
- it requires a reason of at least 10 characters, which is written to the audit
  log with the actor, role, IP and a before/after diff;
- a permanent ban additionally requires the user's name to be typed exactly;
- reversible actions raise a toast with **Undo** that performs the inverse write
  (and writes its own audit entry, so an undo is not a silent gap).

## Audit logs

Append-only by construction. There is no edit or delete control anywhere in the
console, and the audit screen is read-only. Corrections are new entries that
reference the earlier one.

## What is still missing on the server

The mock repository applies permission gating in the UI only. In production the
same table must be enforced in the API: every write in `AdminRepo` needs a
server-side `can(role, permission)` check derived from the session's staff claim,
not from a header the client sends. That is listed as a backend gap in the
project report, together with staff authentication, MFA enforcement and the
append-only audit store.

## What is in the console

| Route | Screen | Permissions it respects |
| --- | --- | --- |
| `/admin` | Dashboard: 12 KPI tiles with Calabar/Uyo split and time range, lazy Recharts trends, needs-attention queue, city split, booking/order counts | `dashboard.view` |
| `/admin/users` | User table, detail panel (profile, verification, sessions, activity, flags), restrict / suspend / reset MFA / recommend ban / permanent ban, bulk restrict | `users.*` |
| `/admin/verification` | Queue with type and age, review panel side by side with the profile, document view behind a typed reason with a logged-view banner, approve/reject templates | `verification.*` |
| `/admin/claims` | Business claims with evidence and a call-to-verify step; approval is blocked until the call is recorded | `claims.decide` |
| `/admin/listings` | Products, used, rentals, spaces; image grid, remove with reason, restore with undo | `listings.*` |
| `/admin/transactions` | Bookings, orders, rentals and space bookings with a timeline; forced state changes for Admin only | `transactions.*` |
| `/admin/payments` | Payment search by reference, status filters, event log; refund queue with over-refund blocked | `payments.view`, `payments.refund` |
| `/admin/pay` | Proximart Pay purchases, stuck requery/refund, provider wallet card with low-balance warning, daily reconciliation mismatches | `pay.*` |
| `/admin/reviews` | Reported reviews with context and keep/remove decisions | `reviews.decide` |
| `/admin/disputes` | Resolution centre: SLA timers, assignment, statements, evidence, messages behind a reason, decision composer, appeals | `disputes.*` |
| `/admin/reports` | Fraud and abuse reports with dispositions | `reports.decide` |
| `/admin/support` | Ticket queue with SLA text labels, thread, canned replies, internal notes, status changes | `support.*` |
| `/admin/catalog` | Places editor, Home category drag-reorder, city and area CRUD | `catalog.edit` |
| `/admin/plans` | Prices in kobo with a live naira preview, active subscriber counts | `plans.edit` |
| `/admin/integrity` | Per-user event history, new events only through a linked decision | `integrity.*` |
| `/admin/promotions` | Deal approvals with reasons | `promotions.approve` |
| `/admin/community` | Posts and Light Status, hide/restore with reasons | `community.moderate` |
| `/admin/agents` | Agent and ambassador roster, active toggle for Super Admin | `agents.manage` |
| `/admin/flags` | Feature flags with rollout percentage, city scope and a confirm dialog | `flags.edit` |
| `/admin/free-tier` | Allowance meters: warning at 70%, critical at 85%, with words as well as colour | `free_tier.view` |
| `/admin/audit` | Append-only audit log with actor, role, action, record, before/after diff, reason, IP | `audit.view` |

The shared table (`components/admin/data-table.tsx`) is built once: cursor
pagination, sorting, column visibility, saved views in `localStorage`, filter
chips, selection plus bulk actions, sticky header, j/k/Enter keyboard movement,
CSV export of the current page, skeletons, empty and error states, and a card
layout below 768px. Filters are written to the URL, so a view can be pasted into
a ticket.

## Unfinished

- Server-side enforcement is not implemented (see above). The console is honest
  about being a mock: the role switcher is labelled as a development control.
- Support cannot raise a refund from the console yet; refunds arrive from the
  existing customer-facing flow. The permission exists, the entry point does not.
- Audit export is the same CSV as every other table; a signed, tamper-evident
  export belongs with the audit store.
- Notification fan-out for decisions (customer and provider emails) is still a
  backend gap; the console records the decision and says both parties are
  notified in the copy, which the server must honour.
