# Commercial schedule inputs (founder decisions)

**Owner of this sheet: the founder.** Prepared by Claude 10, 13 Dec 2026. Source rules: `docs/LEGAL/SELLER_FEES_AND_SETTLEMENT_POLICY.md` (sections 1, 4, 6, 13, 15) and `docs/COMPANY/BUSINESS_MODEL.md` (sections 5, 7, 13).

## How this works
- The platform is built so that **every commercial value is configuration, not code**: versioned, effective-dated, audited, changed only by authorised finance admins, and **fail-closed**. A blank value means **no charge and no payout action**. This is the policy's own rule ("no charge is authorised by a blank field"; "a missing decision must remain NOT SET rather than being filled with an assumed industry standard").
- Engineers and agents **do not choose** rates, tariffs, timetables or the legal entity. You enter or approve them below; they are then loaded as the first commercial schedule version on staging for testing, and on production only by an explicit owner action.
- A server-side **commercial readiness gate** will refuse live-mode checkout until the schedule (section A) and the legal entity (section B) are marked active. Staging and test-mode checkout are unaffected.
- Fill in the **Founder input** column. Anything left blank stays **NOT SET** and the related feature stays off.

## A. Release 1 inputs (needed before real customers pay; target 20 Dec)
| ID | Parameter | What it controls in the system | Anchor already in the repo (not a decision) | Founder input |
|---|---|---|---|---|
| A1 | **Commission mode and rate** | Commission calculated per seller package on a Qualifying Completed Sale | `BUSINESS_MODEL.md` 5.1 and 13 list the beta options: "zero commission, a trial commission or another clearly disclosed arrangement". Default when no rate is approved: **0 (no commission)** | `NOT SET` |
| A2 | **Commission base** | What the rate applies to | `BUSINESS_MODEL.md` 5.1 recommends eligible merchandise (subtotal minus seller-funded discounts). Delivery, tax and provider fees are **not** commissionable unless you say so | `NOT SET` |
| A3 | **Qualifying completed sale event** | When commission is earned | Policy 4.2.1: not on unpaid, cancelled, failed or fully refunded orders; partial refunds adjust proportionally. Which event: delivered, or delivered plus the hold period? | `NOT SET` |
| A4 | **Delivery tariff** | The delivery charge shown to the customer before payment | `BUSINESS_MODEL.md` 5.2: zones or distance bands, parcel size or weight, number of seller packages, remote destinations. No double charge on a consolidated journey. Simplest Release 1 option: one flat tariff per route (direct or hub) plus optional zone table | `NOT SET` (amount per route; zones if any) |
| A5 | **Who receives the delivery charge** | Platform revenue versus carrier pass-through | Policy 4.5: pass-through amounts are not platform revenue | `NOT SET` |
| A6 | **Payout timetable** | When a seller's earned amount becomes payable | Existing code default: earnings release after delivery plus a **3-day hold** (`PLATFORM_FINANCE_HUB_ROADMAP.md` section 3), not yet approved. Release 1 payouts are **admin-recorded**, not automated | `NOT SET` (confirm 3 days or choose another) |
| A7 | **Minimum payout** | Smallest amount a seller can be paid | Policy 13: none unless justified | `NONE` unless you set one |
| A8 | **Reserve or hold rules** | Any amount kept back for risk | Policy 7.3: reserve percentage and duration are NOT SET; no reserve exists by default | `NONE` unless you set one |
| A9 | **Provider fee allocation** | Who bears Paystack fees (seller, platform, customer) | Policy 4.6: confirm against the provider's current tariff; never invented | `NOT SET` |
| A10 | **Seller joining and basic access fee** | Any fee to open a store | Draft agreement: **none** | `NONE` unless you change it |

## B. Legal receiving entity and provider (blocks live payments)
| ID | Parameter | What it controls | Anchor | Founder input |
|---|---|---|---|---|
| B1 | **Legal contracting and payment-receiving entity** (registered name, registration number, tax ID, registered address) | Terms, invoices, receipts, the Paystack account holder | Company records say Everneed is **not yet CAC-registered**; the correct entity must be confirmed before binding terms or live settlement | `NOT SET` (registration status and details) |
| B2 | **Paystack live-mode approval and settlement account** | Live checkout | Policy 6.1: written provider confirmation of the marketplace model is a prerequisite; a successful test payment is not approval | `NOT SET` |
| B3 | **Tax and invoicing treatment** | VAT, withholding, who invoices commission and delivery | Policy 4.7 and 10: needs written advice from a Nigerian tax professional | `NOT SET` |
| B4 | **Seller dispute channel and settlement support owner** | Seller disputes (policy 9.3) | Policy 15 placeholders | `NOT SET` |

## C. Release 2 inputs (January; needed before automated payouts and the full logistics build)
Payout cadence and automation rules; seller bank verification rules; carrier model (own riders, contracted, or hybrid) and costs; hub location and hours; failed-delivery and return charges; packaging and handling fees; two-person approval thresholds for finance actions.

## If a Release 1 input is still blank on 20 Dec
| Item | What happens |
|---|---|
| A1 to A3 (commission) | The commission engine ships and the beta runs with **no commission charged**; nothing is deducted from sellers |
| A4, A5 (delivery tariff) | Checkout cannot show a delivery charge for hub or direct routes; **these routes stay off** until a tariff exists |
| A6 to A8 (payouts) | Payouts stay admin-recorded and manual; no timetable is promised to sellers |
| A9 (provider fees) | No provider fee is passed to sellers |
| B1 to B3 | **Live-mode checkout stays disabled.** Release 1 can complete staging acceptance but cannot take real customer money |
Because B1 and B2 depend on registration and provider approval, they are the items most likely to decide whether 31 Dec can include real payments. Everything else degrades safely.

## What each agent builds against these inputs (no values assumed)
- **Codex 1:** the commercial schedule model and fail-closed enforcement: versioned and effective-dated schedule, seller acceptance record, audit, commercial readiness gate, server-side commission and delivery calculation, plus an audit of what the current `create_order` fee logic already does.
- **Codex 2:** implementation of the tariff and commission calculation, the delivery-code hardening, and tests (including partial refunds and no double commission across parent and seller orders).
- **Claude A:** admin configuration screens (finance admin only), the delivery charge shown at checkout before payment, seller fee disclosure and the seller statement view.
- **Claude B:** test cases for every row above, including the blank-value behaviour in the table "If a Release 1 input is still blank".
