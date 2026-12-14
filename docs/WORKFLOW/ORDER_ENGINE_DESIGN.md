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
