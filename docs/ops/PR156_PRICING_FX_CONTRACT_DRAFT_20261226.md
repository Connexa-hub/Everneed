# PR #156 pricing / FX contract draft — NOT FROZEN (26 Dec 2026)

Status: design proposal only. #156 remains HELD; this document does not authorise code changes, merge, policy activation, FX use or seeding.

## Proposed invariants for owner decision
1. NGN is the proposed canonical settlement and product-price currency. This is NOT yet frozen/approved.
2. No implicit FX. A quote in NGN uses identity conversion. Any non-NGN quote requires an explicitly approved currency route and an immutable FX snapshot.
3. Unsupported, unavailable, stale, unauthorised, invalid or missing FX source/rate/validity data fails closed: no quote and no order create.
4. Never trust client-supplied currency conversion, exchange rate, markup, offer/campaign ID, discount amount, delivery basis, subsidy or fee basis.
5. Quote and create use the same server-owned snapshot. Atomic create consumes it once and revalidates cart/address fingerprint, offer/coupon identity, FX snapshot/version, policy versions, expiry and all amounts.
6. Persist source, base/quote currencies, rate, rate timestamp, validity deadline, source reference, approval identity, policy version and integer minor-unit amounts in immutable quote evidence.
7. All money is integer minor units. Rounding, allocation and residual-cent rules must be deterministic and tested.

## Current code observations (not a sign-off)
- #156 Edge Function currently maps countries to display/Paystack currencies and fetches NGN-based FX from `open.er-api.com`, with an in-memory one-hour cache and markup. That is automatic FX, not an approved immutable policy snapshot.
- Existing `quote_checkout_delivery(p_items,p_address)` derives country/currency and persists delivery quote fingerprints/expiry; it is not yet the complete commercial quote RPC.
- Edge `price()` still computes offers/FX in TypeScript and sets fee `applied = 0`; the private #154 cap helper is not integrated into shopper quote creation.
- The #154 cap helper accepts offer ID, gross, discount, pre-subsidy delivery basis and subsidy inputs, but trusted DB-owned derivation and atomic quote integration remain outstanding.

## Inputs owed before implementation
**Lenient + Finance (commercial/policy owner):**
- Confirm or reject NGN canonical settlement.
- Plan-specific commission rates, minimum commission by currency, delivery minimum basket and small-order surcharge.
- Per-offer/per-campaign discount caps and delivery-subsidy caps, effective dates, approval identity and revocation semantics.
- Allowed currency set; permitted FX provider/source; who authorises source/rate; rate validity/staleness threshold; markup policy (or explicitly zero); outage fallback (fail closed is default).
- Tax/other charge treatment and policy effective/version rules.

**Muse + Finance (shopper/checkout contract):**
- Country/currency support matrix and Paystack settlement requirements.
- Coupon eligibility, stacking, priority and redemption reservation semantics.
- Discount formula, allocation and rounding; pre-subsidy delivery basis; subsidy allocation.
- Seller split and residual-cent convention; tax/fees inclusion; quote expiry and cart/address mutation semantics.
- Legacy checkout compatibility and shopper quote UI / Edge Function cutover gate.

**Codex 2 implementation after approvals:** DB-owned quote RPC; trusted persisted offer/campaign and catalogue resolution; approved FX snapshot; cap enforcement before returning quote plus atomic create backstop; immutable evidence; rollback-only boundary/concurrency/replay/tamper/stale-FX tests. Codex 1 audits. No seed values until written policy approval.

## Decision gate
Until all inputs are approved and versioned, treat the proposed model as draft only. Non-NGN conversion must fail closed if the authorised FX contract is not present. #156 stays HELD; no branch advancement is part of this checkpoint.
