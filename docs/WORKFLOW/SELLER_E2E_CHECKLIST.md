# Seller E2E checklist and contract review

Owner: Claude 1. Written 2 Dec 2026 while E2E is blocked on B1.5 role activation and the owner-authorized staging workflow. **Everything in sections 1 and 2 was done read-only. Nothing in this file has written to staging.** Staging project `vjiadqygpyebpisxslbx` only. No passwords appear here. The Shopflow seller is the existing Google identity (no password login, no reset).

## 1. Contract check: every backend call a seller screen makes (read-only, 2 Dec)

| Call | Used by | On staging |
|---|---|---|
| RPC `my_seller_orders`, `seller_transition`, `my_store_entitlements`, `seller_product_capabilities`, `choose_plan`, `request_store_activation`, `submit_store`, `accept_policy` | orders, home, plan, editor, onboarding | present |
| Tables `stores`, `store_private`, `products`, `product_private`, `store_applications`, `store_verification_checks`, `store_subscriptions`, `collections`, `category_attributes`, `size_charts`, `seller_verification_rules`, `notifications`, `conversations`, `conversation_members`, `profiles` | all seller screens | present |
| Owner policies: insert and update on `stores`, `store_private`, `products`, `product_private`, `store_applications` | settings, editor | present |
| Column UPDATE grants on `stores` for `authenticated`: `name, tagline, about, accent, logo_url, cover_url, storefront_details` (plus `status, categories, city, state, country`, limited by `stores_guard`) | settings | present |
| RPC `my_access` | `ds-access.js` | **missing** (B1 migration `20261129070000` not applied). Client falls back to today's behaviour. |
| Table `store_members` | none today | **missing** (not used by current code) |
| `stores.paused_until`, RPC `seller_set_pause` | holiday mode | **missing** (PR #69 not applied). Holiday mode stays disabled. |

Finding that closes a question from PR #89: `my_seller_orders()` returns 5 of Shopflow's 10 fixture orders **by design**. It only returns rows where `seller_orders.released` is true, so the 5 `pending` orders (not yet released after payment) are correctly hidden. For hub-route orders the customer's phone and street are never returned; city and first name only.

## 2. Permission UX review (read against the B1 contract)

- `my_access()` gives a legacy store owner the full `store_owner` permission set with `compatibility=false`, so owner screens stay fully usable once B1 is applied. Legacy platform admins get a compatibility context with no permissions (platform gates keep today's behaviour, store gates stay denied).
- **Gap found and fixed in this PR (Codex P2 also fixed: access is now loaded before the Orders and Settings screens are drawn, not assumed):** no seller screen asked `EVAccess` anything. Managers, fulfilment and viewers would have seen Accept, Decline and Save buttons the server then rejects. Now: order action buttons (`orders.act`) and the settings Save button (`settings.edit`) follow the server's answer. Denied shows the reason ("Your role cannot do this. Ask the store owner or an Everneed admin.") and no buttons, and Save is disabled with the reason. No server answer keeps today's behaviour. Tests: `tools/web-seller-tests/ds-seller.js` (none / no answer / allowed / denied).
- **Also gated in the follow-up PR:** product editor (`catalogue.edit` disables the whole form, `catalogue.publish` disables Send for review, `inventory.edit` disables the stock section), seller inbox reply (`inbox.reply`, seller side only, shoppers and staff untouched) and earnings (`finance.view`: the page shows the reason and reads no ledger; the home and Me links are hidden). The server still enforces all of them.
- The UI never authorizes anything; every gate is cosmetic and the RPC or RLS policy is the real check.

## 3. Reproducible E2E run (blocked until B1.5 and owner approval; do not simulate grants)

Preconditions (all must be true, record the answer in the run log):
1. Owner has authorized the exact staging operation and #91/#96 are applied; `my_access()` read-only returns a store context for the Shopflow owner (do not edit `profiles.role`).
2. The tester signs in with the Shopflow Google identity in a normal browser at 360 px. No password, no reset.
3. Use only existing fixture data. Create no products, orders or payments unless the owner says so.

Run, in order. Record result, screenshot (no emails or tokens visible) and the console `[upload]` / network errors for each step.

| # | Step | Expected | Writes? |
|---|---|---|---|
| 1 | Open `/portal` | Home card "In progress, not yet delivered" equals the sum of `earning` over the active released orders returned by `my_seller_orders` (compare with the RPC output; do not assume a number). New-orders count is 0 until a pending order is released | no |
| 2 | Open `/portal/orders`, open each of the 5 orders | Labels: Handover, Needs attention (hub issue; **only after PR #89 merges**, before that the raw word `issue` shows), Delivered, On its way, At hub. The "Earned, delivered" stat equals the sum of `earning` of delivered orders (₦27,000 on the last read-only run). No action buttons that have no step | no |
| 3 | Open `/portal/notifications` | Real rows for this person only, grouped by day; Unread filter; Load more | no |
| 4 | Open `/portal/settings` and each of profile, hours, returns, delivery | Fields load from `stores` and `store_private`; Holiday mode row disabled with "Not available yet" | no |
| 5 | Change nothing, press Save on hours | Either the button is enabled (owner) and writes `storefront_details` only, or disabled with the reason (restricted role) | **yes, fixture store only, owner must approve this step** |
| 6 | Add a product photo | Upload succeeds, or the red per-photo message names the reason; send `JSON.stringify(EVUpload.last)` | **yes, owner must approve** |
| 7 | Orders transitions (accept, prepare, ready, hand over) | Only on a released pending order, and only after the owner approves creating or releasing one | **yes, owner must approve** |
| 8 | Sign in as a seller with no store scope (when provisioned) | No seller actions offered; reason shown | no |

Not testable by an agent: real-phone camera and gallery, native Google sign-in on the Hot 70, push notifications, real payments.

## 4. Limits of this review
No signed-in session was used. All backend facts come from read-only SQL on staging on 2 Dec (function and policy definitions, counts, the `my_seller_orders` output as the store owner inside a rolled-back transaction). Browser checks used stubbed Supabase at 360 px.

## 5. Owner device-test script (seller screens, real phone)

For the owner on the Tecno Hot 70 (or any phone), signed in with the Shopflow Google account on the staging site. **No passwords are needed or should be shared. Do not send screenshots that show tokens or emails.** Nothing here marks any E2E step as passed; it only gathers evidence. Steps 1 to 5 only read. Step 6 uploads a photo to the Shopflow fixture store, so do it only after you have said yes to it.

For every step reply with: **step number, "worked" or "broken", and one line on what you saw.** If something looks wrong, add a screenshot.

1. **Home.** Open the staging site and tap **Home**. Report: the "In progress, not yet delivered" amount, and whether any card or tab is cut off at the left or right edge. (Only once PR #120 is merged: also tap **View earnings** on that card and report whether the Earnings page opens.)
2. **Orders.** Tap **Orders**, then tap each order in turn. Report the status word shown on each (for example Handover, At hub, On its way, Delivered, Needs attention) and the words on any button. If you see a raw word such as `issue`, report it.
3. **Notifications.** On Home tap the **Notifications** button. Report: whether rows appear grouped under Today or Earlier, what happens when you tap **Unread**, and whether **Load more** appears. Do not tap **Mark all as read** unless you want those marked.
4. **Settings.** Tap the menu, then **Settings**. Open **Store profile**, **Opening hours**, **Returns and exchanges**, **Delivery and pickup**. Report whether each opens and shows your store's details. Do not press Save.
5. **Earnings link.** Tap **Me**, then **Earnings** under **Money**. Report whether the Earnings page opens and whether the amounts look plausible. (Only once PR #120 is merged; before that there is no Earnings row, which is expected.)
6. **Photo upload (writes, needs your yes).** Tap **Products**, then **Add product**. Type a name and a price, choose a category, then tap the photo box and pick one photo from the gallery. Report: whether the photo thumbnail appears, and if a red message appears under it, the exact words. Then, in the browser address bar, open the developer console if you can and send the text printed by `JSON.stringify(EVUpload.last)`; if you cannot open it, say so. Do not publish the product: leave the page without saving (the photo itself is already uploaded to the store's staging storage).

Send each result as plain text. If a step needs a sign-in you cannot complete, stop and say which step.
