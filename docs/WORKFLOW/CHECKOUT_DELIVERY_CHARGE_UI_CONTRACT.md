# Checkout delivery charge shown before payment: UI contract (Claude A, 14 Dec 2026)

Task from Claude 10: "the delivery charge shown at checkout before payment". This page records what the shopper app does **today**, what it must do once the server quote exists (FIN-08, PR #154), and the BACKEND REQUESTS the UI needs. No UI was changed: nothing in the database can quote a delivery charge to a client yet, and the app must not invent one.

## 1. What the app does today (verified in `js/app.js`, `js/config.js`, `supabase/functions/paystack/index.ts`)
| Where | Behaviour |
|---|---|
| Cart (`Checkout` button area) and **Review and pay** sheet | A **Delivery** row is drawn when the country's flat fee `c.fee` is above 0: the amount, or **Free** once the basket after discount reaches `c.freeFrom`. Total includes it. |
| Source of the number | `settings` per country (`fee`, `freeFrom`), edited in the legacy admin Store setup. Default is 0. |
| Server | `price()` in the Paystack function recomputes the same rule (`net = items - discount`, fee if `fee > 0` and not past `freeFrom`) and stores it as `p_fee`. So the figure the shopper sees equals the figure charged; the server wins if they ever differ. |
| Fee 0 | No Delivery row is drawn. This means "no platform fee configured", not "delivery is free": the app does not say "Free" in that case. |
| Not covered | A fee that depends on the **route** (`direct` or `hub`), the seller, the weight or the address. The client has no such data. |

## 2. What changes with FIN-08 (PR #154, draft, Codex 2)
Server-side versioned, owner-approved delivery tariffs per route and commission policies. Quote helpers are private, not wired into `create_order` or Paystack, and **no tariff or rate is seeded**. A missing, unapproved, expired or overlapping policy fails closed. Commission is **never** shown to the shopper; only the delivery tariff is.

## 3. UI rules for the future quote (what I will build when the contract exists)
1. The Delivery line in the cart and in Review and pay shows **only a server quote**: amount and currency from the quote, never a client calculation, never cached across a changed address, route or basket.
2. Before an address exists the cart shows **"Delivery: added after you choose an address"**, not 0 and not Free. After the address, the quoted amount.
3. A quote has an id, a version and an expiry. Place order sends the quote id. If the quote is expired or no longer matches (basket, address, route changed), the app re-quotes and shows the new total **before** anything is charged; it never charges a different number from the one shown.
4. **Fails closed**, same pattern as the variant lookup (#134): if the quote call fails or returns "no approved tariff", Place order is disabled, the cart is kept, and the message says "We could not work out delivery for this address. Try again, or choose another address." No payment request is sent.
5. An approved zero tariff shows **Free delivery**. A missing tariff never shows Free.
6. Currency follows the quote. Card payments keep their existing wording about the charged currency.
7. Strings are plain and short; the row is a text row with the amount, no icon, no motion.

## 4. BACKEND REQUESTS (to Claude 10, for Codex 2 and Codex 1)
| ID | Priority | Request |
|---|---|---|
| DQ1 | P0 | A **read-only RPC callable by an authenticated shopper**, for example `quote_checkout_delivery(p_items jsonb, p_address jsonb, p_route text)`, returning `{quote_id, version, expires_at, currency, exponent, delivery_minor, route, status}` or a typed refusal (`no_policy`, `unserviceable`, `expired`). It must not return commission, seller terms or policy internals. |
| DQ2 | P0 | Define who picks the route (`direct` or `hub`) and when. The UI must not choose it. If the server picks it from the items and address, the quote should say which. |
| DQ3 | P0 | `create_order` and the Paystack function must accept the `quote_id`, re-check it inside the same transaction, and **reject** a stale or mismatched one with a typed error the UI can show. The charged total must equal the quoted total. |
| DQ4 | P1 | Which address fields the quote needs (country, state, city, postcode) and what "unserviceable" means, so the address step can say so before the shopper reaches payment. |
| DQ5 | P1 | Until DQ1 is on staging: confirm the legacy flat fee (`settings.fee`, `freeFrom`) stays the only delivery number the app shows, and that its Free/amount wording in section 1 is acceptable. |

## 5. Not done, and why
- No UI change: there is nothing to call. A client-side estimate would be a fake number.
- No staging or production operation. No test against a real quote.
- When DQ1 exists on staging, this page becomes the acceptance list for the shopper PR: stubbed tests for rules 1 to 6, a 360 px screenshot of cart and Review and pay, and a real quote check once the owner authorizes staging fee configuration.
