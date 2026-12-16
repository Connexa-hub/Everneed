# Checkout disclosures: where each one lives (Claude A, 16 Dec 2026)

| Disclosure | Before this PR | After this PR |
|---|---|---|
| Seller identity | Product page only (`Stores.soldBy`, `js/stores.js`). Not in the cart or the Review sheet. | Review sheet shows "Sold by <store name>" on every item line (`sellerOf`, `js/app.js`). Name comes from the store row; nothing is invented. |
| Total including delivery | Cart and Review show Items, Discount, Delivery (when the fee is above 0) and **Total**; the Place order button repeats the total. The Paystack function recomputes the same rule server side. | Unchanged, plus one line under the total: "The total above, including delivery, is the full amount you will pay." |
| Taxes | The order code and `create_order` add no tax line. There is no tax setting in the shopper app. | No tax claim is made. **Owner decision TX-1:** whether seller prices include any applicable taxes and how that is worded. Until then the app says only that the total is the full amount. |
| Refund rights | Not shown at checkout. | Review sheet says "Refund and dispute rules are in the Terms", linked when the country config has a Terms URL (`terms` in `js/config.js`, empty today so it is plain text). The public `/terms` page has the clause as a placeholder marked for owner confirmation. |

## Open items (owner / backend, not invented here)
- TX-1 tax wording (above).
- RF-1 the actual refund and dispute rules and their time limits, for `/terms` and the Review line.
- LG-1 company name, CAC number, address and support contacts at production. Placeholders stay on staging.
- Terms URL per country in `js/config.js` once the final legal pages are published.

Tests: `tools/shop-tests/checkout-disclosures.test.mjs`. Not tested in a real checkout on a device or on staging.
