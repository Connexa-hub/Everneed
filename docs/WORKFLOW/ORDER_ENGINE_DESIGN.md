# Everneed Order Engine — Current-State Audit and Design

**Owner:** Codex 1  
**Target:** 16 December 2026  
**Status:** Working design draft, 14 December 2026  
**Branch:** `codex1/order-engine-design-20261214`  
**Scope:** order creation, quote/pricing integrity, inventory reservation, seller-order decomposition, routing, payment handoff, fulfilment state, cancellation/refund boundaries and financial reconciliation.

> Design only. No SQL, migration, RLS, Edge Function, staging data, payment configuration or production change is made by this document. Existing orders and historical migrations remain compatible.

## 1. Executive finding

Everneed already has a substantial order-creation transaction. `public.create_order(...)` is not an empty placeholder: it validates the cart and product availability, reserves legacy stock, calculates the parent total, chooses direct-versus-hub routing, redeems an offer, writes the parent order and delivery secret, creates one seller order per store, writes order items and commission rows, calculates seller earnings and returns the parent order.

The correct design is **not a wholesale replacement of `create_order`**. Preserve the existing atomic creation boundary as the compatibility foundation, make its responsibilities explicit, and progressively separate immutable quote/financial facts from mutable operational state.

Two source states must not be conflated:

1. **Current `web-portal`:** migration `007_marketplace_functions.sql` contains the legacy size/product-stock implementation.
2. **Proposed integration:** PR #145 contains a forward-only replacement with variant-aware pricing/reservation, corrected two-decimal precision and variant cancellation restoration. It is based on an older #103 head and is not merge-ready. Treat it as proposed, not integrated or deployed.

The card path is designed to go further: v1 immutable quote wrapper → v2 item/store financial allocation snapshot → campaign budget hold → payment attempt → verified settlement → journal. PR #107 routes card checkout through `create_order_with_financial_snapshot_v2`; #145 is the combined integration candidate but needs refresh and exact-head validation. Bank transfer, WhatsApp and card-later/POD still call legacy `create_order`.

## 2. Audit: what `create_order` computes today

Source: `supabase/migrations/007_marketplace_functions.sql` on `web-portal`; function blob `0c07414141584b330bcb978868ace0a42831652f`. It is SECURITY DEFINER and the schema snapshot records EXECUTE for `service_role` only. Recheck the exact ACL, caller identity and function configuration on the final integration head before release.

### 2.1 Input and cart validation
Inputs include buyer UUID, JSON cart, country, payment method, customer delivery details, effective conversion rate, currency, base-currency discount, offer payload, delivery fee and optional saved-card ID.

It:
- Requires a JSON array with 1–50 entries and quantity 1–50.
- Loads each product joined to its store; rejects missing, unpublished or non-live products.
- Enforces the product country allow-list when configured.
- Maps payment method to initial status and rejects unsupported methods.
- Restricts WhatsApp and card-later flows to official-store products.

**Gap:** this is not yet a complete typed cart contract. Required keys, strict JSON object shape, duplicate-line policy, currency normalization, min/max quantity policy and all numeric bounds should be explicit at the engine boundary. Some malformed inputs may fail later through casts or table constraints rather than deliberate domain errors.

### 2.2 Pricing and parent total
It reloads current product prices server-side, multiplies by quantity, accumulates a base-currency merchandise subtotal, caps the supplied base discount at that subtotal, and computes:

`total = round((base_subtotal - base_discount) * effective_rate + delivery_fee, 2)`

It persists currency, parent total, converted discount, delivery fee, coupon code and a reduced offer description. The denormalized `orders.items` JSON stores product ID, name, size, displayed unit price and quantity.

**Gap:** legacy `create_order` does not itself freeze FX source/time, markup, currency exponent, pricing-policy version, exact offer identity/funding split or complete item-level refund allocations. It trusts the server-side caller's effective rate and pricing arguments, not a client-supplied unit price.

### 2.3 Inventory reservation
It conditionally decrements a size-specific `products.stocks` JSON entry or product-level `stock`. Each update checks available quantity, so competing updates serialize on the row and a losing checkout fails. The SQL transaction ensures later failure rolls back earlier stock decrements and offer effects.

**Gap:** legacy inventory is size/product-stock based. It does not identify a first-class reservation record with lifecycle/expiry/restoration state, and it does not understand `product_variants` as a checkout identity.

### 2.4 Seller decomposition and commission
It creates one `seller_orders` row per distinct store, with base-currency subtotal and configured acceptance deadline. It creates `order_items` linked to parent and seller order, and `order_item_fees` for commission.

Commission selection:
1. zero for official store;
2. store commission override;
3. category commission policy;
4. global commission default;
5. less store-plan commission discount, floored at zero.

Seller-order commission is the sum of item commission; earning is subtotal minus commission.

**Currency boundary:** seller-order subtotal/commission/earning are base-currency values; buyer-facing order and item totals are in order currency. Do not mix or post them as if they share a currency. FIN-02A v2 is intended to freeze per-item commission and seller-payable values in buyer-currency minor units.

### 2.5 Routing
- Multiple stores → Everneed hub.
- One store → direct only if global direct delivery is enabled, store direct delivery is enabled, and customer state or city matches a configured delivery zone.
- Otherwise → hub.

A route reason is persisted.

**Boundary:** this is eligibility routing, not distance optimization, capacity planning, hub selection, courier assignment or a logistics quote engine. It does not calculate distance-based fees or decide “too far” beyond configured zone matching.

### 2.6 Offer, status and side effects
It caps the supplied base discount at merchandise subtotal, calls `redeem_offer` when an offer ID is present, maps payment method to initial order/payment status, creates a delivery code in `order_secrets`, writes order/seller/item/fee rows and returns the parent order.

It does **not** itself create a Paystack attempt/reference, verify a charge or webhook, settle a payment, post FIN-03 journal entries, assign hub/courier resources, prove custody/OTP/POD, execute a provider refund, or implement a complete order-creation idempotency key. These are separate functions/Edge Function responsibilities or remaining work.

## 3. Wrappers and integration path

### 3.1 V1 immutable quote
Migration `027_payment_checkout_snapshot.sql` introduces `create_order_with_snapshot(...)`. It validates server-generated FX provenance and supported currency exponent, calls `create_order` inside the same transaction, locks/reloads the persisted order, builds deterministic per-item quote/refund allocations from persisted `order_items`, stores a versioned immutable snapshot and SHA-256 hash, then returns the order.

If snapshot creation fails, nested order creation, inventory reservation and offer redemption roll back together. This is a good compatibility pattern: retain the existing creator for order/stock/seller-order rows and add an atomic quote boundary around it.

### 3.2 V2 financial allocation
The #103 recovery branch contains private immutable v2 snapshot storage/validation and a deterministic builder. It freezes item-level gross, eligible discount, seller/platform funding, seller consideration, commission and seller payable; aggregates by store; records campaign-budget reservations; and keeps signed checkout rounding separate from promotional discount funding. The #107 card path calls `create_order_with_financial_snapshot_v2`, which composes v1 quote creation and v2 allocation in one database transaction.

The #107 rollback-only fixture exercises wrapper → payment attempt → verified settlement → balanced journal. Its prior exact-head approval does not automatically approve a refreshed combined integration branch.

### 3.3 Non-card compatibility gap
Card checkout is routed to v2; bank transfer, WhatsApp and card-later/POD remain on legacy `create_order`. Therefore the platform does not yet have one universal immutable quote/financial-snapshot contract across all payment methods. Each non-card lifecycle needs an explicit contract before claiming equivalent reconciliation.

## 4. Proposed order-engine architecture

Keep one atomic order-creation boundary, but make its internal responsibilities explicit:

1. **Command and identity:** trusted buyer identity, strict cart schema, request idempotency key, bounded lines/quantities, country and fulfilment destination.
2. **Product/variant resolution:** reload product/store/variant; validate publication, store-live state, country, seller plan and quantity bounds; resolve active variant/sale price server-side; never trust client price, stock or store ownership.
3. **Quote and policy:** calculate base/buyer-currency amounts, exponent, FX rate/source/time, markup, delivery fee, policy versions, promotion identity/scope/eligible lines/funding source. Use integer minor units for buyer-currency allocation.
4. **Inventory reservation:** lock and reserve exact product/variant stock; persist reservation identity and source bucket; restore only that reservation, exactly once, on expiry/cancel/reject.
5. **Order decomposition:** one parent, one seller order per store, immutable item identity linking parent, seller order, product and variant; persist route decision and reason.
6. **Financial allocation:** freeze per-item gross, eligible discount, seller/platform funding, seller consideration, commission, seller payable, delivery allocation and signed rounding; reconcile item → store → order before return.
7. **Payment handoff:** create/reuse attempt against immutable quote; provider reference and exact amount/currency/exponent are server-owned; retries never reprice an existing quote.
8. **Operational lifecycle:** seller acceptance/preparation, hub intake/consolidation, dispatch, courier custody, OTP/POD, delivery and exception states; every transition checks actor, resource scope and current state.
9. **Cancellation/refund/reconciliation:** release stock once; release unused campaign holds; calculate refund eligibility from frozen allocations; distinguish internal approval, provider submission and provider-confirmed refund; use immutable journal reversals.
10. **Audit/observability:** actor, reason, before/after state, idempotency key, snapshot hash, correlation IDs and safe error codes; never log credentials or unnecessary personal/payment data.

### 4.1 Transaction boundaries
Order rows, items, inventory reservation, offer redemption, v1 quote, v2 allocation and platform budget hold must commit or roll back together for card checkout. Provider network calls must remain outside the database transaction: durably create the attempt/reference, call provider, then record initialization result. Verified settlement is a separate idempotent transaction keyed to the attempt/provider event.

Do not claim non-card flows have equivalent guarantees until their quote, proof-of-payment and transition contracts are defined.

### 4.2 State ownership
Keep three concepts distinct:
- **Commercial order:** created/awaiting payment, paid/confirmed, cancelled, partially fulfilled, fulfilled.
- **Payment:** awaiting, initializing, pending, succeeded, failed, reconciliation required, partially refunded/refunded.
- **Fulfilment:** seller acceptance/preparation, hub custody/consolidation, dispatch, courier custody, delivered, exception.

Existing `orders.status`, `orders.payment_status` and `seller_orders.status` must remain backward-compatible. Define a transition matrix mapping existing statuses, actors, preconditions, side effects and parent synchronization. Do not introduce a competing state machine without mapping every current trigger and status.

## 5. Decisions required before implementation

Claude 10 and the owner must explicitly resolve:
1. Order idempotency key scope, retention, duplicate response semantics and intentional parallel orders.
2. Quote expiry, stock-reservation timing, and what happens when a quote expires while a provider attempt is pending.
3. Payment-method matrix: card, bank transfer, WhatsApp, POD/card-later and future virtual account; snapshot/proof requirements for each.
4. Delivery-fee ownership: parent, seller package or route leg; discount funding and refundability.
5. Offer scopes, eligible items, seller consent, platform budget, usage reservation/consume/release and expiry.
6. Commission policy versioning and when rates/plan discounts/overrides are frozen.
7. Inventory semantics: tracked/untracked stock, variants, backorders, reservation expiry and duplicate restoration protection.
8. Multi-seller fulfilment: independent seller packages, hub consolidation, partial rejection/cancellation, partial delivery proof and fee allocation.
9. Refund policy: item/package allocation, delivery fee, partial refunds, chargebacks and provider-confirmation states.
10. Currency policy: explicit exponent map, FX provenance, residual allocation and base-currency vs order-currency accounting.
11. Customer data minimization, seller/role visibility and retention.
12. Legacy orders without snapshots: preserve as legacy/unreconciled; never fabricate FX, funding or refund allocations.

Do not invent commission rates, discounts, fees, subsidies, payout timing or refund policy. These are owner/finance decisions.

## 6. Risks and integration gates

- Legacy `create_order` rounds NGN/KES display unit prices to zero decimals while line/parent totals use two decimals. Proposed #145 forward migration changes item precision; verify on refreshed integration.
- Legacy checkout is not variant-aware. Proposed #145 adds variant identity, server-resolved variant/sale price, reservation flags and cancellation restoration. Buyer `variant_id` must be proven end-to-end before variant purchases are enabled.
- Base-currency seller-order commission/earning must not be treated as buyer-currency liability; v2 snapshot is the bridge.
- Card is the only payment path routed to v2; non-card flows remain legacy.
- V1 quote allocation is not a substitute for v2 funding/commission allocation.
- Legacy cancellation creates an internally approved refund and notification; that is not provider-confirmed refund execution.
- Legacy `confirm_payment_core` must not bypass attempt identity and exact amount/currency checks on card settlement.
- Current direct/hub selection is coarse eligibility logic, not a full logistics engine.
- PR #145 is stale against #103 and must be refreshed, tested and independently reviewed.
- #103 migration-history/CX-04 and checkout/payment review gates remain separate merge/release blockers. This design waives none of them.

## 7. Acceptance criteria for 16 December

The final design must contain:
- source-backed function inventory and call graph for order creation, payment, seller transitions, hub/dispatch, cancellation and refund;
- field-by-field data ownership/currency matrix for orders, seller orders, items, fees, snapshots, attempts, reservations, deliveries, refunds and journals;
- transaction/rollback diagram separating DB atomic work from provider network calls;
- state-transition matrix with actor, preconditions, side effects and idempotency;
- payment-method compatibility matrix;
- explicit invariants and regression cases for inventory, price, discount funding, commission, rounding, partial seller cancellation/refund and multi-seller routing;
- migration-first implementation sequence preserving historical orders and never rewriting applied migrations;
- owner decisions, unresolved blockers and explicit out-of-scope items.

**No implementation starts from this draft.** After Claude 10 confirms the task ID, reviewer(s) and owner decisions, submit the final design as a focused documentation PR. Implementation then splits into separately owned, reviewed and tested migration/code slices.


## 8. Source-backed function and event inventory

This inventory is based on the current `web-portal` source, principally migration 007, the 026/027 payment lifecycle migrations, the Paystack Edge Function and the existing read-only legacy-path audit. Names below describe current responsibilities, not a claim that every path is production-ready.

| Function / component | Current responsibility | Trust boundary / observed limitation |
|---|---|---|
| Paystack Edge Function checkout handler | Authenticates buyer, derives server-side pricing context and calls order RPC | Current source calls `create_order_with_snapshot` for card and legacy `create_order` for bank, WhatsApp and `card_later`. Must keep buyer identity tied to JWT; no client amount/price authority. |
| `public.create_order` | Parent order, stock decrement, route, offer redemption, seller-order/item/fee rows and delivery secret | SECURITY DEFINER, service-role grant in grant block. Legacy `search_path=public`; unqualified names/temp table require a dedicated hardening refactor, not a blind search-path alteration. |
| `public.create_order_with_snapshot` | Calls legacy creator and attaches immutable v1 quote/hash in same DB transaction | Service-role only. Snapshot failure rolls back nested order creation. Current Edge Function card path calls this wrapper. |
| `public.create_order_with_financial_snapshot_v2` | Intended card path composing v1 quote, v2 allocation and campaign hold | Service-role-only integration in the combined work. Must verify exact merged function signature and Edge Function call on the refreshed integration head. |
| `private.confirm_payment_core` / `public.confirm_payment` | Locks order, marks paid, releases seller orders, creates sale/commission legacy ledger rows, notifies and syncs parent state | Legacy core returns `already` if already paid without comparing a second provider transaction with the original successful attempt. Card must use verified attempt/snapshot settlement path, not this as a substitute. |
| `public.report_payment` | Buyer records a bank-transfer report and reference/note | Authenticated buyer ownership check; report is not proof of payment. Admin verification is a separate action. |
| `public.admin_confirm_payment` | Admin-confirmed transfer via legacy settlement core | Must be limited to transfer states; never used to confirm a card charge. |
| `public.seller_transition` | Store owner/admin advances seller package; enforces ownership, release, allowed transition and blocks hub/delivery-only transitions | Store owner or admin. Calls `private.cancel_so` for reject/cancel; direct route can create/update delivery on seller out-for-delivery. |
| `public.hub_receive` | Admin checks each seller-order item and moves package to `at_hub` or `issue` | Admin-only. Current JSON validation requires every expected item but migration 017 hardening must also reject extra/duplicate item IDs and require exact one-to-one coverage. |
| `public.hub_consolidate` | Requires all active seller packages to pass hub check, moves them to consolidated and creates one parent delivery | Admin-only; one delivery row per parent order. Cannot represent split consignments. |
| `public.dispatch` | Assigns courier fields to the parent delivery, moves consolidated packages to out-for-delivery and sets auto-confirm deadline | Admin-only; no dedicated courier assignment/acceptance or append-only custody-event record in this legacy routine. |
| `public.mark_delivered` / `public.confirm_received` / `public.confirm_received_for` | Validates direct seller/admin delivery code or buyer confirmation; invokes delivery core | Rate-limits code attempts. Legacy code is four-digit plaintext in `order_secrets`; `private.deliver` marks all active seller packages delivered for the parent. Code hardening and consignment-specific POD remain required. |
| `private.cancel_so` / `private.cancel_order_core` | Cancels/rejects package or parent, restores legacy product stock, creates legacy refund request for paid released packages, reverses seller ledger rows and syncs parent | Uses proportional allocation from mutable order-item totals. It creates an `approved` refund and “refund is on its way” notification; this does not execute Paystack. Stock restoration needs reservation identity and exactly-once protection for variant-aware checkout. |
| `public.refund` | Admin records a refund and adjusts legacy seller ledger | Current implementation marks refund `processed` immediately and posts local ledger adjustments; no provider refund confirmation. Must not be used as proof customer funds returned. |
| `public.release_earnings` / `public.run_scheduled_jobs` | Moves eligible legacy sale/commission ledger rows to available after delivery/hold; expires rentals, handles missed seller acceptance and auto-confirms deliveries | Scheduler installation must be independently verified. A function existing in SQL does not prove a cron schedule is active. |
| `public.record_payout` | Admin records payout reference and debits legacy seller ledger | Manual bookkeeping, not a Paystack Transfer submission or provider-confirmed payout. |
| `private.payment_attempts` / provider inbox / provider refunds | 026 foundation for immutable attempt identity, durable webhook inbox and provider refund execution state | Private-only; Edge Functions use narrowly scoped RPCs. Receipt of webhook is not settlement; legacy refund state is not provider success. |
| `private.order_financial_snapshots_v2` | Frozen per-item/store funding and commission allocations | Immutable snapshot; validate reconciliation and matching budget reservation before settlement/refund consumes it. |

## 9. Data ownership and currency matrix

The key design rule is that one checkout has multiple accounting views. The same numeric value must never be copied between base-currency and buyer-currency columns without an explicit conversion and provenance.

| Record | Identity / grain | Primary owner | Amount / currency meaning | Mutability rule |
|---|---|---|---|---|
| `orders` | One customer checkout / parent | Platform order engine | Buyer-facing currency, parent total, discount, delivery fee, payment and commercial status | Operational status changes; legacy commercial values retained for compatibility. v1/v2 snapshots are write-once. |
| `seller_orders` | One seller package per parent/store | Platform creates; seller operates; hub/admin controls protected steps | Legacy subtotal, commission and earning are base-currency values in the legacy model; do not assume buyer-currency. | State changes only through authorized transition RPCs; accounting snapshots remain historical. |
| `order_items` | One line/package item | Platform order engine | Product/variant identity, quantity and persisted line totals; currency interpretation must follow the exact schema/version. In v1/v2 allocation use snapshot minor units, not inferred live prices. | Item identity and quote facts must not be silently repriced after checkout. |
| `order_item_fees` | Commission record per item | Platform policy engine | Legacy commission basis/rate; v2 must freeze the applied rate and minor-unit amount. | Historical policy version/rate must be reproducible; no retroactive rate changes. |
| `checkout_snapshot` v1 | One immutable parent quote | Trusted checkout wrapper | FX source/time/rate, markup, currency exponent, gross/net, delivery and deterministic per-line refundable allocations in integer minor units | Write once; hash must match canonical JSON. Legacy orders may have no snapshot. |
| `order_financial_snapshots_v2` | One immutable financial allocation per parent | Trusted financial builder | Buyer-currency minor units for seller/platform discount funding, commission, seller payable and store aggregates | Immutable; exact sum and budget-hold reconciliation required. |
| `payment_attempts` | One provider attempt | Payment service | Integer minor-unit amount, ISO currency, exponent, provider reference and snapshot identity | Attempt identity/amount immutable; lifecycle state advances through trusted RPC. One active attempt per order is enforced in the 026 design. |
| `provider_event_inbox` | One deduplicated provider event | Verified webhook processor | Sanitized evidence and signature verification result | Event identity/evidence immutable; only processing bookkeeping changes. |
| `offer_budget_reservations` | One platform subsidy reservation | Campaign budget service | Platform-funded discount in campaign currency minor units | Reserve once; consume on verified paid event; release on eligible unpaid cancellation/expiry; no overspend under concurrency. |
| `deliveries` | Currently one shipment per parent order | Hub/dispatch operations | No customer charge authority; route, carrier details, status and proof | Current unique parent-order shape cannot represent split consignments; design extension required before split delivery. |
| `refunds` | Legacy refund request per parent/package | Support/admin workflow | Legacy numeric major-unit amount; must be bounded by frozen refundable amount | Legacy `approved`/`processed` not provider confirmation. Link to separate provider refund execution evidence. |
| `provider_refunds` | Provider execution per refund request | Payment service | Exact amount in minor units, currency/exponent, provider ref and idempotency key | Immutable identity/amount; state only advances from provider evidence. |
| `ledger_entries` | Legacy seller-facing balance movements | Platform finance routines | Legacy seller balance view, not a full double-entry journal or provider cash balance | Preserve for compatibility; reversals are separate rows/status evidence. |
| FIN-03 journal (target) | Balanced transaction with debit/credit postings | Finance ledger | Per-currency balanced postings, account chart and provider clearing reconciliation | Append-only; corrections through reversing transactions. |

**Outstanding schema verification:** before the final PR, inspect the current schema snapshot and migration history for exact numeric precision and currency semantics of `order_items.unit_price`, `order_items.line_total`, `seller_orders.subtotal/commission/earning`, `order_item_fees`, `refunds.amount` and the latest FIN-02A item fields. Where a field's currency is not explicitly stored, its contract must be documented and the final integration test must prove the conversion path.

## 10. Current state-transition matrix

This matrix records the observed legacy flow and the proposed control requirements. It is not a new status enum proposal.

| Aggregate | Observed current transitions | Authorized actor / guard | Side effects and unresolved control |
|---|---|---|---|
| Parent order after checkout | Method-dependent initial status: card `awaiting_payment`, bank `awaiting_transfer`, WhatsApp `sent`, card-later `awaiting_delivery` | Trusted service-role checkout path | Parent, seller packages, items, stock and delivery secret created in one transaction. Need idempotency key and explicit quote expiry. |
| Parent payment | `awaiting_transfer` → `payment_reported`; verified/approved settlement → `paid` | Buyer can report own transfer; admin confirms transfer; verified provider path settles card | Report is not payment proof. Legacy settlement creates seller ledger entries and releases seller packages. Duplicate successful provider event must compare attempt identity and amount/currency. |
| Seller package | `pending` → `accepted` → `preparing` → `ready`; hub path `ready` → `handover_pending`; direct path can progress to `out_for_delivery` | Authenticated store owner for own package or admin; package must be released; transition graph via `private.so_step_ok` | Seller cannot set delivered/at_hub/consolidated. Reject/cancel calls package cancellation, restores stock and may create legacy refund. |
| Seller package cancellation | Eligible non-terminal package → `rejected` or `cancelled` | Seller only when still pending for seller cancellation; admin can resolve protected cases | Restores stock; paid released package produces proportional legacy refund approval and seller-ledger reversal. Need frozen allocation and idempotent reservation release/provider refund. |
| Hub intake | `handover_pending` → `at_hub` or `issue` | Admin/hub operator via `hub_receive` | Item checks stored as JSON. Require exact expected item IDs once each, condition, count, receiving actor, timestamp and custody event. |
| Hub consolidation | All active seller packages `at_hub` → `consolidated` | Admin/hub operator | Creates one delivery row per parent. Need consignment entity for partial/split consolidation and package-to-consignment mapping. |
| Hub dispatch | Parent `ready_for_delivery` and route hub → `out_for_delivery`; consolidated seller packages also transition | Admin/dispatcher via `dispatch` | Writes courier name/phone/note and timestamp. Need dispatcher/courier identity, custody acceptance, scan evidence and idempotent event. |
| Direct dispatch | Seller package transition to `out_for_delivery` on direct route | Seller owner/admin via seller transition | Creates/updates parent delivery. Must ensure only one active package/route and proper courier evidence. |
| Delivery | Parent `out_for_delivery`/`shipped` → `delivered`; active seller packages also marked delivered | Direct seller/admin code path, buyer confirmation path or scheduled auto-confirm | One parent event currently marks all active packages delivered. Must separate delivery fact from payment collection; code should be hashed, expiring, single-use and consignment-scoped. |
| Refund | Legacy automatic cancellation can create `approved`; admin `refund` writes `processed` | Admin | Both are internal records/ledger effects, not provider refund confirmation. Provider execution needs attempt linkage, idempotency, bounded cumulative amount and terminal provider evidence. |
| Seller earnings | Legacy sale/commission ledger entries become `available` after delivered + configured hold | Scheduled `release_earnings` routine | Verify scheduler installation and ensure disputes/refunds/KYC/settlement hold eligibility. Available is not the same as cash in provider balance. |
| Payout | Admin enters reference and amount; legacy payout/ledger rows created | Admin | Not automated transfer. Target must use payout batch/item, provider reference, idempotency and verified provider transfer result. |

### 10.1 Required invariants across every transition

- A caller may change only a resource they own or are explicitly authorized to operate; hub and platform scopes must not be inferred from store ownership.
- Every transition locks the aggregate row(s), checks the current state and writes the state change plus required audit/outbox side effects in the same transaction.
- Retrying the same command/event must not double-reserve stock, consume campaign budget twice, create duplicate ledger/journal postings, send duplicate provider refunds or deliver the same consignment twice.
- A parent order is not paid because a buyer reported a transfer or because a delivery code was entered.
- A delivered package does not imply a successful delayed card charge; collection and fulfilment are independent.
- A refund request approved internally is not a completed provider refund.
- Seller payable, available seller balance, platform cash and provider-settled funds are distinct quantities.
- Partial seller cancellation must not cancel or refund unrelated seller packages beyond the frozen allocated amount.
- Legacy orders without snapshots remain legacy; do not synthesize a fake v1/v2 snapshot from current catalog or FX values.

## 11. Transaction and external-side-effect boundaries

| Operation | Same database transaction | External call boundary | Retry key / evidence |
|---|---|---|---|
| Checkout creation | Parent + seller orders + items + stock decrement/reservation + offer redemption + v1 quote + v2 allocation + platform budget hold | None inside SQL transaction | Buyer-scoped checkout idempotency key; canonical snapshot hash |
| Payment initialization | Persist attempt/reference and immutable amount before network request; record provider response afterward | Paystack initialize/charge request outside DB transaction | Attempt ID/idempotency key and stable provider reference |
| Webhook receipt | Verify signature on raw body, insert deduplicated inbox event and mark receipt | No provider side effect in inbox transaction | Provider + event key; signature evidence |
| Payment settlement | Lock attempt/order; verify exact amount/currency/reference/state; mark attempt success; release seller packages; post balanced journal; consume campaign hold | Provider verification query before settlement if webhook evidence is insufficient | Provider transaction ID/reference unique constraint |
| Cancellation before payment | Lock parent/package; move status; release owned stock reservation; release offer hold; close or expire payment attempt only when safe | If provider attempt is unresolved, reconcile before assuming no charge occurred | Cancellation command ID and reservation IDs |
| Refund | Create bounded refund request and reserve refundable balance; write state/audit | Submit provider refund after durable request; record response; reconcile async status | Refund idempotency key + provider refund reference |
| Hub handover / dispatch / POD | Lock seller package/consignment; append custody event; update current-state projection; audit | Carrier integrations, if any, outside transaction | Unique scan/event ID; actor, timestamp and evidence hash |
| Payout | Calculate eligible amount and reserve it atomically; create payout batch/item | Paystack Transfer outside transaction; reconcile callback/status | Stable transfer reference/idempotency key |
| Journal correction | Append reversal and replacement postings atomically | No external call | Original transaction ID and correction reason |

No SQL transaction may remain open while waiting on Paystack, carrier APIs, email, SMS or other network services. Persist intent first; perform external action; then persist verified outcome.

## 12. Payment-method compatibility matrix

| Method | Current order creation | Snapshot / attempt | Payment proof / settlement | Current assessment |
|---|---|---|---|---|
| Card at checkout | Current Edge Function uses `create_order_with_snapshot`; combined integration intends v2 wrapper | v1 exists; v2 path in #107/#145 integration | Paystack verification/webhook and attempt settlement path | Closest to target; exact-head combined PR, amount/currency and journal regression still required. |
| Bank transfer | Legacy `create_order` | No complete v1/v2 snapshot/attempt on the current legacy path | Buyer report then admin confirmation through legacy core | Report is not proof. Needs frozen quote, transfer reference verification/reconciliation and idempotent settlement. |
| WhatsApp | Legacy `create_order` | No immutable snapshot/attempt in current path | Manual/out-of-band process; exact payment evidence not established by creator | Must define whether this is a draft/reservation or a confirmed order before launch. |
| Card later / pay-on-delivery | Legacy `create_order` with `awaiting_delivery`; after receipt Edge Function recalculates current pricing and charges saved authorization | No v1 snapshot/payment_attempt on this path; not covered by 029–031 recovery | Delivery can be marked before charge; retries can generate a new reference | High-risk compatibility exception. Business decision required to retain/remove. If retained, snapshot at checkout, stable attempt after consent/delivery, same reference on retry, payment separate from delivery. |
| Future virtual account | Not established by current order creator | Must use same immutable quote/attempt identity model | Provider transfer/account credit must be verified and reconciled | Design for provider-independent payment method; do not claim implemented. |
| Pay on delivery without saved card | Not established as a complete path | No complete snapshot/attempt | Cash collection/receipt process not established | Do not expose as available until operational, accounting and fraud controls are approved. |

## 13. Implementation sequencing after design approval

1. **Integration baseline:** refresh #145 against the exact accepted #103 head; reconcile migration-order checker, all six review threads, v1/v2 contracts, variant buyer payload and exact-head CI. Do not merge until review and CX-04 owner gate are resolved.
2. **Order creator hardening:** preserve public signature compatibility; make cart validation strict; resolve buyer identity from trusted context; harden `search_path` safely; add idempotency and quote expiry; add tests for duplicate requests and concurrent inventory.
3. **Variant reservation:** bind cart line to variant ID, resolve active/sale price server-side, persist reservation identity and restore once on every eligible terminal path. Keep legacy size/product stock for legacy orders.
4. **Quote/finance parity:** define and test snapshot requirements for each payment method; ensure item/store/order totals reconcile in integer minor units; freeze offer, commission, FX and delivery policy provenance.
5. **Payment-method lifecycle:** remove or safely redesign `card_later`; implement bank-transfer proof/reconciliation; define WhatsApp order semantics; only then claim all channels use the same quote/attempt controls.
6. **Refund provider execution:** make refund requests bounded against snapshot allocations; provider submit/confirm lifecycle; handle partial package cancellation and duplicate requests; never mark processed before provider evidence.
7. **Fulfilment consignment model:** add package-to-consignment mapping and append-only custody events before split consignments or multiple deliveries; strengthen POD code storage/expiry/one-time consumption.
8. **Finance/payout:** integrate balanced journal and provider settlement reconciliation; replace manual payout recording with provider-confirmed transfer workflow; verify seller KYC/hold/dispute controls.
9. **Staging acceptance:** migration replay on clean DB, upgrade-path tests, DB regression suite, security/ACL/RLS review, checkout/payment E2E, hub/courier/POD E2E, refund/payout simulations and low-end device QA.
10. **Production gate:** owner-authorized operations only after backups/restore drill, secrets and provider account verification, monitoring/alerts, rollback plan, legal/business policy approvals and final independent security review.

## 14. Immediate design risks requiring owner decisions

- Should `card_later` / pay-on-delivery be retained at all? Its present path marks delivery before attempting the charge and reprices after checkout.
- Should WhatsApp checkout create a stock-reserved order, a quote/draft, or a manually confirmed order? Current creator reserves stock and writes seller packages despite the external payment/contact workflow.
- Should bank-transfer orders reserve stock immediately and for how long? No expiry contract is evident in the current creator.
- What is the approved quote/stock hold expiry, and how should a late Paystack success be handled after cancellation/release?
- Is delivery fee charged once per parent, allocated across seller packages, or tied to consignments? Current creator stores one parent delivery fee and v1 snapshot policy labels delivery refund admin-review-required.
- Can a parent have partial fulfilment and partial delivery, or must every seller package be delivered together? Current `deliver` marks all active packages delivered at once.
- What is the source of truth for FX quote validity and customer-visible currency? Pricing policy and payment exponent must be versioned.
- Which actor may initiate, approve and execute a refund? Current legacy admin function conflates internal refund approval with processed status.
- What hub roles can perform receive, consolidation and dispatch? Existing routines use `need_admin()`; the role-plane model must authorize scoped operations without granting broad platform admin.
- Is there a separate carrier/courier app or does dispatcher record a carrier manually? Current `dispatch` records name/phone/note only.
- Who owns the operational setup and monitoring of the scheduled acceptance/auto-confirm/earnings-release jobs?
- What policy and legal approvals are needed for payout holds, seller fees, chargebacks, delivery liability and saved-card consent?



### 10.2 Exact legacy seller-package transition graph

The current `private.so_step_ok(old_status, new_status, route)` permits the following edges (self-transition is accepted):

| From | Allowed next states |
|---|---|
| `pending` | `accepted`, `rejected`, `cancelled` |
| `accepted` | `preparing`, `cancelled`, `issue` |
| `preparing` | `ready`, `cancelled`, `issue` |
| `ready` | `cancelled`; direct route → `out_for_delivery`; hub route → `handover_pending`; also `issue` |
| `handover_pending` | `at_hub`, `cancelled`, `issue` |
| `at_hub` | `consolidated`, `issue` |
| `consolidated` | `out_for_delivery`, `issue` |
| `out_for_delivery` | `delivered` |
| `issue` | `ready`, `at_hub`, `cancelled` |

The seller-facing RPC further restricts these edges: sellers cannot set `delivered`, `at_hub` or `consolidated`; only the hub/admin operations can do those steps. A seller may reject only with a reason; a non-admin seller may cancel only while the package is still `pending`. A package must be `released` before seller transition.

**Important implementation nuance:** the graph includes `handover_pending → issue`, but the legacy `hub_receive` path writes `issue` when any item is missing/damaged. Migration 017 hardens item-check shape and exact coverage. A later hub resolution path must explicitly map `issue → ready`, `issue → at_hub` or cancellation and preserve the original discrepancy evidence rather than overwriting it.

### 10.3 Parent-order projection is derived, not an independent free-form workflow

The current `private.sync_order(order_id)` loops over active seller packages and derives the parent status:
- no active seller packages → parent cancelled (and payment status becomes refunded only if previously paid);
- parent `paid` + all active packages accepted/preparing/ready/handover/at-hub/consolidated/out-for-delivery/delivered → parent `confirmed`;
- parent `confirmed` + any active package in preparation/ready/handover/at-hub/consolidated → parent `preparing`;
- parent `preparing` + all active packages ready/out-for-delivery/delivered on direct route, or consolidated/out-for-delivery/delivered on hub route → parent `ready_for_delivery`.

It does not derive parent status from every conceivable partial fulfilment state. The current parent `private.deliver` marks all non-cancelled/non-rejected seller packages delivered when the parent delivery is confirmed. This is a whole-parent shipment model, not per-package POD.

The target design should keep this projection backward-compatible while making parent state derivation deterministic and tested. If partial delivery or multiple consignments are introduced, define package/consignment-level delivery state first and derive parent state from all active packages; do not reuse the current all-packages-delivered helper for a partial shipment.



## 15. Exact pricing and accounting arithmetic observed in migration 007

The current source comments in migration 007 explicitly define NGN as the legacy base currency:
- `seller_orders.subtotal`, `seller_orders.commission`, `seller_orders.earning` and `order_item_fees.commission_amount` are NGN/base-currency values.
- `orders.total`, `orders.discount`, `orders.delivery_fee`, `order_items.unit_price` and `order_items.line_total` are buyer/order-currency major-unit values.

For each cart line, the function loads `products.price` (base NGN), computes `line_base = price × qty`, and accumulates `sub_base`. It then calculates:
- `disc = least(p_discount_base, sub_base)`;
- `orders.total = round((sub_base - disc) × p_k + p_fee, 2)`;
- `orders.discount = round(disc × p_k, 2)`;
- display precision `dg = 0` for NGN/KES and `2` otherwise;
- `order_items.unit_price = round((line_base / qty) × p_k, dg)`;
- `order_items.line_total = round(line_base × p_k, 2)`;
- `order_item_fees.commission_amount = round(line_base × commission_rate / 100, 2)` in NGN;
- seller-order subtotal is the sum of the underlying `line_base` amounts in NGN; seller commission is the sum of NGN fee rows; seller earning is subtotal minus commission.

Therefore:
1. The zero-decimal NGN/KES issue affects the displayed/persisted item unit price, not the two-decimal item line total or parent total. It can make `unit_price × qty` differ from `line_total`.
2. The delivery fee `p_fee` is added after conversion; callers must provide it in buyer/order currency. It must not be multiplied by `p_k` again.
3. The parent discount and item line totals are buyer currency, while seller commission/earning are NGN. A naive refund formula that divides buyer-currency item totals and multiplies by NGN seller-order subtotal is a mixed-currency allocation risk.
4. The legacy commission is calculated on undiscounted base line value; the v2 financial snapshot introduces a buyer-currency commission/payable view but must not silently rewrite the historic NGN ledger basis.
5. The current schema does not store a currency column on each `order_item_fees` row or legacy `seller_orders` row. Their NGN meaning is a table-level contract, and all downstream readers must preserve it.

The exact numeric rounding mode and database column scales must be covered by regression tests on the target schema; the formulas above describe the expressions in migration 007, not a new policy decision.



## 16. Codex 2 independent technical review — incorporated findings

Codex 2 reviewed the design against the current `web-portal` tree and read-only staging catalog/settings. These findings are accepted as design constraints, not as authorization for staging changes.

### 16.1 Route must be resolved before delivery is quoted

Current Paystack `price()` reads `settings[country].fee/freeFrom` and sends the resulting `p_fee` into `create_order`. The database then selects direct-versus-hub route inside `create_order`. The fee is therefore not proven to be the fee for the route that is ultimately selected. The SQL function accepts the caller-supplied fee as an input and adds it directly after currency conversion.

**Target contract:**
1. Validate cart lines and destination.
2. Resolve route eligibility from the same validated products/stores/destination and available operations.
3. Resolve an explicitly approved route/service tariff and free-delivery threshold for the selected country/currency/route.
4. If route or tariff is missing/unapproved, fail closed or offer only another route with an approved tariff; do not treat missing settings as free delivery.
5. Persist route, route reason, tariff/policy ID and version, currency/exponent, calculation basis, fee and refund treatment in the immutable quote.
6. Pass a server-computed quote identity into order creation; the database validates it against the persisted route and quote rather than trusting an arbitrary fee argument.

The checkout must calculate one parent-level delivery quote only. If future consignment splitting changes delivery cost, it must be a new disclosed/approved quote or a platform-funded operational variance—not an undisclosed second customer charge.

### 16.2 Commission configuration is not commercial approval

The current creator selects store override → category rate → `private.pol('commission_pct', 10)`, applies plan discount and writes `order_item_fees`. A legacy staging setting contains `commission_pct: 10`, but the Seller Fees & Settlement Policy explicitly says **Commission rate: NOT SET** and states that no charge is authorised by a blank field or that policy alone.

**Target contract:**
- A seeded default or historical 10% value is legacy configuration, not founder/legal approval.
- Before a non-zero commission is applied, require an owner-approved, versioned, effective-dated commercial schedule and evidence that the seller accepted the applicable schedule.
- If no approved schedule/acceptance applies to the order, do not silently fall back to a non-zero default. Fail closed or apply only a separately approved zero-commission schedule.
- Freeze schedule ID/version, seller acceptance evidence, rate, calculation basis, effective time and policy decision on the order's financial snapshot.
- Define whether commission is calculated before/after seller-funded and platform-funded discounts, tax, delivery and other charges. Do not infer this from legacy arithmetic.
- Keep quote, earned, journal-posted and payable as distinct financial milestones. Payment confirmation alone is not seller earnings; fulfilment/return/dispute rules determine when payable becomes eligible.

### 16.3 Delivery tariffs and operating areas are not approved

The staging read-only settings check found no country-keyed fee/free-threshold rows for the checked initial-market country/currency keys. The Delivery & Fulfilment Policy expressly says it does not approve any delivery area, tariff, time, hub address or service guarantee.

**Target contract:** distinguish:
- approved zero-fee route/tariff;
- approved positive-fee route/tariff;
- missing/unapproved tariff;
- route operationally unavailable.

Only the first two are quotable. Missing configuration must never silently become a free service. The route must be disabled or the checkout must fail with a safe, actionable message until the owner approves coverage and pricing.

### 16.4 Variant price must have one authoritative resolution path

The current Edge Function normalizes buyer cart entries to `{ id, size, qty }`, dropping any incoming `variant_id`. Its `price()` helper reloads only `products.price`, while the staging creator resolves active variant/sale price. Thus the Edge Function quote and the database order creator can use different prices.

**Required integration regression:**

`buyer cart (variant_id) → Edge Function normalized cart → active variant/sale-price resolution → offer/commission/delivery quote → create_order input → persisted order_items.variant_id + unit_price + line_total → v1/v2 snapshots → payment_attempt amount`

The same server-resolved line-price set must feed all downstream calculations. Never price from product base price in one layer and variant sale price in another. #134 and refreshed #145 remain explicit prerequisites before variant checkout can be described as end-to-end.

### 16.5 Commission basis, rounding and delivery allocation

The final financial contract must state, with worked test vectors:
- commission base for each item after seller-funded discount and platform-funded discount;
- treatment of tax, delivery, refunds, chargebacks and non-qualifying sales;
- per-item commission rounding and deterministic residual assignment;
- how item totals reconcile to seller-package and parent totals;
- whether delivery fee is parent-level only or allocated to seller packages for accounting/refunds;
- how a package refund treats the shared parent delivery fee without refunding it multiple times.

No formula should be selected until the commercial schedule and delivery policy are approved. Legacy NGN seller ledger amounts must remain distinct from v2 buyer-currency minor-unit allocations.

### 16.6 Call graph and access-control boundary

Observed current call path for card checkout:

`buyer → Paystack Edge Function (JWT auth) → price()/offers/settings/FX → create_order_with_snapshot (service_role) → create_order (service_role) → orders + seller_orders + order_items + order_item_fees + stock/offer writes → immutable v1 snapshot → create_payment_attempt → Paystack initialize/charge → signed webhook inbox → server-side verify → settle_verified_payment_attempt → financial journal + seller-order release`

The intended v2 integration inserts the v2 allocation builder and campaign budget reservation into the same order-creation transaction before payment attempt creation. Verify this exact call path on the refreshed #145 head before treating it as current.

Non-card paths currently differ:
- bank transfer / WhatsApp / card-later checkout → Paystack Edge Function → legacy `create_order`;
- bank report → authenticated `report_payment` → admin transfer verification/confirmation through legacy `admin_confirm_payment` / `confirm_payment_core`;
- card-later delivery confirmation → `confirm_received_for` → `private.deliver` → legacy `chargeSaved` reprices and calls Paystack with a new timestamp reference → legacy `confirm_payment`. This is not protected by the current immutable attempt lifecycle.

Fulfilment path:
`seller_transition` → seller package state / `private.sync_order` → `hub_receive` → `hub_consolidate` → `dispatch` → `mark_delivered` or buyer `confirm_received` → `private.deliver` → scheduled auto-confirm / earnings release as applicable.

Cancellation/refund path:
`cancel_order` or `cancel_order_for` → `private.cancel_order_core` → `private.cancel_so` → stock restoration + legacy refund row/ledger reversal; separate admin `refund` writes a `processed` legacy refund and ledger adjustment. Provider refund execution is a distinct 026 `provider_refunds` layer and must be wired and confirmed; legacy `processed` is not provider success.

**ACL rule:** public/client entry points may be granted only to their intended role and must enforce actor/resource scope inside the routine. `create_order`, `confirm_payment`, `cancel_order_for` and `confirm_received_for` are service-role-only in the recorded migration grants. Seller, hub and admin RPCs are authenticated entry points with internal ownership/role checks. Payment-attempt, provider-event, provider-refund, v2 snapshot and journal tables are private-only and accessed through narrowly scoped trusted RPCs. SECURITY DEFINER routines require explicit owner, EXECUTE ACL, fixed safe search_path and internal authorization review. Re-check exact ACLs on the refreshed integration and target staging catalog; the repository's older grant snapshot is not proof of today's live ACL.

### 16.7 Commission lifecycle

The engine must expose distinct, auditable milestones:
1. **Quoted:** the approved commercial schedule and rate are evaluated for the checkout; no seller liability or revenue is posted.
2. **Order accepted / payment verified:** immutable item/store allocation is bound to the paid order; this is not automatically final earned revenue if the commercial agreement defines completion/fulfilment as the earning event.
3. **Earned:** the contractual earning event occurs (to be approved; current product policy expects qualifying completed sales, subject to refund/return/chargeback rules).
4. **Journal-posted:** balanced debit/credit entries record the commission and corresponding seller payable/clearing liability in the same idempotent financial event.
5. **Seller-payable:** seller package meets the approved delivery, return-window, dispute and verification gates; amount is not necessarily provider-settled cash.
6. **Paid out:** provider transfer is confirmed/reconciled; only now may the amount be labelled paid.

POD, courier code entry, payment webhook receipt, internal refund approval and a manually entered payout reference are not substitutes for these milestones.



## 17. Schema precision and minor-unit audit (source-verified)

The base marketplace schema in `004_marketplace_core.sql` declares the following amount columns as PostgreSQL unconstrained `numeric` (no declared precision or scale): `orders.delivery_fee`, `seller_orders.subtotal/commission/earning`, `order_items.unit_price/line_total`, `order_item_fees.commission_rate/commission_amount`, `refunds.amount`, `ledger_entries.amount` and `payouts.amount`. The migration does not enforce a fixed decimal scale for these columns. Their effective precision therefore comes from explicit function arithmetic, constraints and the consuming contract—not from a `numeric(p,s)` declaration. The legacy ledger and payout tables separately default `currency` to NGN; seller-order and item-fee rows have no currency column.

This matters for two reasons:

- Do not describe the old schema as intrinsically two-decimal or zero-decimal. The function explicitly rounds selected values; the columns themselves do not.
- Do not infer currency from a numeric scale. The documented legacy contract is NGN for seller-order subtotal/commission/earning and item-fee commission; parent/item checkout amounts follow the order currency. A future multi-currency ledger must carry currency explicitly at each accounting grain.

### 17.1 Three different precision concepts

Keep these distinct:

1. **Database storage:** unconstrained `numeric` in the legacy marketplace tables above.
2. **Legacy display rounding:** `create_order` chooses `dg = 0` for NGN/KES and `dg = 2` for other currencies when persisting `order_items.unit_price`; it separately rounds `line_total` and parent totals to two decimal places.
3. **Provider currency exponent:** migration 027's v1 wrapper explicitly accepts NGN, GHS, KES, ZAR, GBP and USD with exponent 2, then stores payment attempts in integer minor units under migration 026. This is the quote/provider representation and must not be confused with the legacy display-rounding variable `dg`.

The current wrapper's supported-currency list is an explicit allow-list, not a general ISO-4217 currency metadata service. Extend it only with a reviewed exponent source and regression fixtures.

### 17.2 Concrete legacy rounding mismatch

For an illustrative NGN line with base unit price ₦100.49, quantity 3 and effective conversion rate 1:

- `order_items.unit_price = round(100.49, 0) = 100`;
- `order_items.line_total = round(100.49 × 3, 2) = 301.47`;
- the displayed unit price multiplied by quantity is ₦300, while the persisted line total is ₦301.47.

This is not a database-scale truncation; it is the legacy function applying different explicit rounding rules to unit and line amounts. A buyer-facing item view that recomputes line total from displayed unit price will disagree with the parent/order snapshot. The refreshed variant-aware implementation must choose one canonical exact amount representation and derive display values from it; it must not silently change historical rows.

### 17.3 What v1 snapshot actually freezes

Migration 027 derives `gross_minor` from persisted `order_items.line_total × 100`, not from `unit_price × qty`. It allocates `net_merchandise_minor` proportionally across item gross values using floor for earlier rows and gives the final row the deterministic remainder ordered by item ID. It stores `recorded_order_discount_minor` separately from the derived `allocated_discount_minor`, and allows a signed aggregate rounding adjustment between gross merchandise and net merchandise.

Consequences and required tests:

- Snapshot gross and payment amount must reconcile to the persisted parent totals in integer minor units, including delivery fee, without recomputing from the rounded display unit price.
- Assert `sum(items.gross_minor) = amounts.gross_merchandise_minor` and `sum(items.net_refundable_minor) = amounts.net_merchandise_minor`. Assert the aggregate fields `allocated_discount_minor = greatest(gross_merchandise_minor - net_merchandise_minor, 0)` and `rounding_adjustment_minor = greatest(net_merchandise_minor - gross_merchandise_minor, 0)` independently; do not derive either from a netted sum of item-level positive-only fields.
- Assert `amounts.total_minor = amounts.net_merchandise_minor + amounts.delivery_fee_minor` and equals the payment-attempt amount for the same quote.
- Test one-line and multi-line orders, NGN/KES legacy display rounding, fractional FX, discounts, free/paid delivery and last-row remainder behavior.
- Do not assume `recorded_order_discount_minor` equals the sum of item `discount_allocation_minor`: the wrapper derives allocation from gross versus persisted net merchandise, so conversion/rounding can create a distinct adjustment. Preserve both facts and test their relationship.
- Refund eligibility must be bounded by the frozen item-level refundable allocations and cumulative successful refunds; a legacy `refunds.amount` numeric value alone is not a minor-unit or provider-success proof.

### 17.4 Exact legacy amount contract and remaining verification

| Field | Base declaration in 004 | Current documented meaning |
|---|---|---|
| `orders.total/discount/delivery_fee` | `numeric` | Buyer/order currency; explicit creator rounding and v1 snapshot conversion to integer minor units |
| `seller_orders.subtotal/commission/earning` | `numeric` | Legacy NGN/base currency; no per-row currency field |
| `order_items.unit_price/line_total` | `numeric` | Order currency; unit price has legacy `dg` display rounding while line total is rounded to 2 |
| `order_item_fees.commission_rate/commission_amount` | `numeric` | Legacy commission rate and NGN/base-currency commission amount; no currency field |
| `refunds.amount` | `numeric` | Legacy major-unit amount; no currency/exponent or provider execution identity |
| `private.payment_attempts.amount_minor` | `bigint` | Exact provider amount in minor units, paired with ISO currency and exponent |
| `private.provider_refunds.amount_minor` | `bigint` | Exact provider refund amount in minor units, paired with ISO currency and exponent |

The 026/027 files are migration definitions on the repository branch; their presence does not prove they have been applied to staging or production. Exact live column types, function definitions, grants and trigger state must be checked on the intended target after migration replay. The prior schema snapshot is based on an older commit and must not be represented as current live catalog evidence.

## 18. Worked reconciliation fixtures (illustrative, not approved policy)

These are engineering test vectors, not Everneed's approved commercial rates, fee schedule or refund policy. They deliberately use a zero commission rate and no promotion so that the engine's arithmetic can be tested without inventing seller terms.

### 18.1 Single seller, NGN, no discount

Assume an approved test fixture with two items: line A gross ₦1,000.00, line B gross ₦2,000.00, delivery ₦500.00, no discount, and exponent 2.

- Merchandise gross = 300,000 minor units.
- Merchandise net = 300,000 minor units.
- Delivery = 50,000 minor units.
- Parent/payment total = 350,000 minor units.
- Item refundable allocations = 100,000 and 200,000 minor units.
- Sum of item allocations + delivery = payment amount.

Expected assertions: parent total equals payment attempt amount; item allocations sum exactly to net merchandise; delivery remains a separate parent component until an approved delivery-refund allocation policy exists.

### 18.2 Multi-seller proportional remainder

Assume three item gross values of 100, 100 and 100 minor units and a persisted net merchandise amount of 299 minor units due to an illustrative one-minor-unit rounding difference.

- Proportional floor allocations for the first two items = 99 and 99.
- Final item receives deterministic remainder = 101.
- Total item net allocations = 299 exactly.

The resulting per-item v1 fields are refundable allocations 99, 99 and 101, with item-level discount-allocation fields 1, 1 and 0 and a rounding-adjustment field of 1 on the last item. This fixture intentionally demonstrates that the deterministic last-row remainder can make one item's net allocation exceed its gross by one minor unit; it does not establish that the last item or its seller should bear commercial loss. Before v2 becomes the universal allocation contract, owner/finance must approve a fair residual policy (for example, deterministic largest-remainder distribution with stable tie-break), then tests must pin the approved rule.

### 18.3 Partial seller cancellation/refund bounds

For a two-seller order with frozen refundable item allocations of 12,500 and 7,500 minor units, a cancellation of seller A must not refund more than 12,500 minor units for merchandise, and must not alter seller B's package or payable allocation. Delivery-fee treatment remains unresolved and must not be guessed. Repeated cancellation/refund commands must be idempotent; cumulative provider-confirmed refunds may never exceed the original successful payment amount or the policy-approved refundable cap.

## 19. Updated implementation gates

Before implementation can be split into migrations/code slices:

1. Refresh #145 onto the accepted #103 integration base and resolve conflicts; validate its exact function definitions, variant ID propagation, stock reservation/restoration and cancellation behavior.
2. Decide and test one canonical order-currency amount model; remove legacy mismatch for new orders without rewriting historical order rows.
3. Make route resolution precede delivery quote calculation; bind an approved tariff/version or fail closed.
4. Require owner-approved commission schedule/version and seller acceptance; do not fall back to the legacy 10% seed as a commercial decision.
5. Agree currency exponent source, integer-minor-unit conversion and deterministic rounding/residual allocation.
6. Approve offer funding, delivery allocation/refund, partial seller cancellation, return and chargeback policy.
7. Prove every payment method's quote/attempt/verification path and keep provider network calls outside SQL transactions.
8. Verify exact ACLs, function ownership/search_path, migration replay, staging catalog and regression suite on the refreshed integration head.
9. Keep all legacy orders without immutable snapshots explicitly legacy/unreconciled; never synthesize missing financial facts.

These gates extend the 16 December acceptance criteria; they do not authorize implementation, staging writes or production changes.
