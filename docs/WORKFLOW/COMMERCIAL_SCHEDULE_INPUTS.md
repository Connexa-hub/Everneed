# Commercial schedule inputs

**Status 16 Dec 2026:** values below are recorded as **Muse's owner-operator decision under the owner's 14 Dec delegation, as stated by Muse (comment 7712809708 on issue #45, author `Connexa-test`)**. They are not seeded on staging and nothing is charged until: (a) the staging sequence is complete; (b) Codex 1 confirms that #154 and #156 can represent every row below. Production, live money (Paystack live) and final legal text remain the owner's decisions.

Rules that still apply (`docs/LEGAL/SELLER_FEES_AND_SETTLEMENT_POLICY.md`): every commercial value is configuration (versioned, effective-dated, audited, finance-admin only); a blank value means no charge and no payout action; live-mode checkout is refused until the schedule and legal entity are active; no person or process may invent a value that is not recorded here.

## A. Release 1 values
| ID | Parameter | Value | Source |
|---|---|---|---|
| A1 | Seller plans kept | Free ₦0 (5 products); Starter ₦3,000 per month (25 products); Growth ₦8,000 per month (200 products); Pro ₦20,000 per month (unlimited products) | Muse decision, 14 Dec |
| A2 | Commission rate | Base 10 percent; Growth 8 percent; Pro 6 percent. The relayed decision does not state a separate Free or Starter rate: Codex 1 to confirm they use the base rate | Muse decision |
| A3 | Minimum commission | ₦300 per order | Muse decision |
| A4 | Commission base | Eligible merchandise (subtotal after seller-funded discounts); delivery, tax and provider fees are not commissionable | Business Model 5.1 recommendation, not overridden |
| A5 | Delivery paid by | The buyer | Muse decision |
| A6 | Small-basket rule | Minimum delivery basket ₦3,000, or a ₦300 small-order fee below it | Muse decision |
| A7 | Everneed-funded discount cap | At most 2 percent of gross merchandise value | Muse decision |
| A8 | Delivery subsidy cap | At most 1 percent of gross merchandise value | Muse decision |
| A9 | Delivery tariff amounts per route or zone | **NOT SET in the relayed decision** (the server derives the route: multi-seller is always hub; direct only when direct delivery is on and the seller's zones include the destination, both off by default) | Muse to supply; blocks the delivery quote |
| A10 | Serviceable states and cities | **NOT SET** (every destination returns `unserviceable` until set) | Muse to supply |
| A11 | Payout timetable | **NOT SET.** Existing code default is a 3-day hold after delivery, not approved. Release 1 payouts are admin-recorded, not automated | Confirm or change |
| A12 | Minimum payout, reserve rule, provider-fee allocation | **NOT SET.** None applies until set | Confirm |
| A13 | Seller joining fee | None (draft agreement) | unchanged |

## B. Legal entity and live money (owner)
CAC and company support details come at production; staging legal pages use clearly marked placeholders (Muse decision). Legal receiving entity, Paystack live-mode approval and settlement account, and tax treatment remain **NOT SET** and are the owner's. Live-mode checkout stays disabled until they exist.

## C. What must be true before any value is seeded
Staging sequence complete; Codex 1 confirms plan-specific rates, the minimum commission, the small-order fee and both caps are representable in #154 and #156; Claude B has test cases for every row including the blank behaviour (no commission charged, routes without a tariff stay off, live checkout disabled).
