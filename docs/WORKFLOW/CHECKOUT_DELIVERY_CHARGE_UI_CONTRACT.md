# Checkout delivery charge shown before payment: UI contract (Claude A, 14 Dec 2026)

Task from Claude 10: "the delivery charge shown at checkout before payment". This page records what the shopper app does **today**, what it must do once the server quote exists (FIN-08, PR #154), and the BACKEND REQUESTS the UI needs. No UI was changed: nothing in the database can quote a delivery charge to a client yet, and the app must not invent one.

## 1. What the app does today (verified in `js/app.js`, `js/config.js`, `supabase/functions/paystack/index.ts`)
| Where | Behaviour |
|---|---|
| Cart (`Checkout` button area) and **Review and pay** sheet | A **Delivery** row is drawn when the country's flat fee `c.fee` is above 0: the amount, or **Free** once the basket after discount reaches `c.freeFrom`. Total includes it. |
| Source of the number | `settings` per country (`fee`, `freeFrom`), edited in the legacy admin Store setup. Default is 0. |
| Server | The legacy Paystack `price()` recomputes the same flat-fee threshold rule and stores it as `p_fee`; the server is authoritative for the delivery component. This does **not** guarantee the full displayed total equals the charged total for non-NGN currencies: the client and server use independent FX caches and their rates can differ. A server-confirmed full total must be shown before payment. |
| Fee 0 | No Delivery row is drawn. This means "no platform fee configured", not "delivery is free": the app does not say "Free" in that case. |
| Not covered | A fee that depends on the **route** (`direct` or `hub`), the seller, the weight or the address. The client has no such data. |

## 2. What changes with FIN-08 (PR #154, draft, Codex 2)
PR #154 adds server-side versioned, owner-approved delivery tariffs per route and commission policies; PR #156 wires route-aware tariff resolution into atomic order creation and Paystack. DQ1–DQ3 shopper quote RPC/Paystack quote support is being added on the refreshed #156 branch, not yet merged to `web-portal` or deployed to staging. **No tariff or commission rate is seeded.** A missing, unapproved, expired or overlapping policy fails closed. Commission is **never** shown to the shopper; only the delivery tariff is.

## 3. UI rules for the future quote (what I will build when the contract exists)
1. The Delivery line in the cart and in Review and pay shows **only a server quote**: amount and currency from the quote, never a client calculation, never cached across a changed address, route or basket.
2. Before an address exists the cart shows **"Delivery: added after you choose an address"**, not 0 and not Free. After the address, the quoted amount.
3. A quote has an id, a version and an expiry. Place order sends the quote id. If the quote is expired or no longer matches (basket, address, route changed), the app re-quotes and shows the new total **before** anything is charged; it never charges a different number from the one shown.
4. **Fails closed**, same pattern as the variant lookup (#134): if the quote call fails or returns "no approved tariff", Place order is disabled, the cart is kept, and the message says "We could not work out delivery for this address. Try again, or choose another address." No payment request is sent.
5. An approved zero tariff shows **Free delivery**. A missing tariff never shows Free.
6. Currency follows the server quote and actual payment attempt. If the order/attempt currency is GBP, say GBP; do not say USD unless the attempt is actually charged in USD.
7. Strings are plain and short; the row is a text row with the amount, no icon, no motion.

## 4. BACKEND REQUESTS (to Claude 10, for Codex 2 and Codex 1)
| ID | Priority | Request |
|---|---|---|
| DQ1 | P0 | An authenticated shopper RPC `quote_checkout_delivery(p_items jsonb, p_address jsonb)` returning `{quote_id, version, expires_at, currency, exponent, delivery_minor, route, status}` or a typed refusal (`no_policy`, `unserviceable`). It must derive currency and route server-side; it must not accept `p_route` or return commission, seller terms or policy internals. Quote issuance may persist a short-lived private token but must not reserve stock, create an order or initiate payment. |
| DQ2 | P0 | The database selects route from the validated cart and destination: multi-seller => `hub`; a single seller uses `direct` only when platform direct delivery is enabled and the seller's configured delivery zones include the destination state or city; otherwise `hub`. The quote returns the selected route. The UI must not choose or override it. |
| DQ3 | P0 | Paystack `action=quote` returns the delivery quote plus the full authoritative server total in integer minor units. `action=create` requires `quote_id` and `expected_total_minor`; it recomputes and rejects a changed total before order creation. `create_order` receives the quote ID and a database order trigger locks/re-checks shopper, cart/variant/quantity fingerprint, full destination, currency, server route, expiry, one-time use and the exact still-approved tariff inside the order transaction. The charged total must equal the server total shown by the quote. |
| DQ4 | P1 | Required: supported ISO-3166-1 alpha-2 country, street, state/province and city; postcode/ZIP is optional. State/city drive the current route-coverage contract; street and optional postcode are bound to the quote to prevent reuse at a different destination. Unsupported country or no derivable route is `unserviceable`; a valid route without exactly one approved tariff is `no_policy`. |
| DQ5 | P1 | Until DQ1 is deployed and enabled on staging, keep the legacy `settings.fee` / `freeFrom` as the only delivery number shown. Fee zero means no legacy fee is configured (no Delivery row), not free delivery. The full total may still differ across client/server FX caches; the future shopper flow must display the server-confirmed full total before payment. |

## 5. Not done, and why
- No shopper UI change is included in this backend handoff: the UI must not invent a route-based estimate. The frontend quote display remains a separate task after the API is reviewed and deployed to the target environment.
- No staging or production operation. No tariff/policy rows seeded and no test against a real quote.
- When DQ1 exists on staging, this page becomes the acceptance list for the shopper PR: stubbed tests for rules 1 to 6, a 360 px screenshot of cart and Review and pay, and a real quote check once the owner authorizes staging fee configuration.
