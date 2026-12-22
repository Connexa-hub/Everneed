# Seller parity checklist: web portal today -> app seller previews v3

Source: code in `web/assets/js` on `web-portal` @ `2b1ef7b` (22 Dec 2026). Status column says what the web does **today**: **Live** (works), **Gated** (screen exists, locked or "not available yet" by plan or backend), **Flag** (behind a feature flag), **Not merged** (PR exists, not in `web-portal`), **Absent** (not in the web portal). Preview ids point to the images in this folder (`v3-<id>-<light|dark>-<sample|empty>.png`).

| # | Web feature / screen (code evidence) | Web status today | App preview | Type |
|---|---|---|---|---|
| 1 | Home / Overview: store name and status, counters (New orders, In progress, Earned delivered, Live products, In review), "Get ready to sell", "To do", "Recent orders", "Growth tools" (`ds-seller.js`) | Live | `ov-a`, `ov-b`, `ov-c` | Present (3 variants) |
| 2 | Orders list with status filters (`ds-seller.js`, `ds-app.js`) | Live | `orders` | Present |
| 3 | Order detail and status actions: Mark ready, Send out for delivery, Decline order with a reason for the shopper, Cancelled (`ds-seller.js`) | Live | `order` | Present |
| 4 | Products list, status filters, search, archive product (`ds-seller.js`) | Live | `products` | Present |
| 5 | Add and edit product: photos, details, category specifications, stock, publish (`ds-seller.js`, `ds-editor.js`, `upload.js`) | Live | `edit` | Present |
| 6 | Options and variants, stock for all variants (`ds-editor.js`) | Live (basic). Full variant manager is PR #133, **Not merged** | `variants` | Present, marks #133 |
| 7 | Volume pricing (price tiers by quantity) | Gated: "not available yet" | `grow` | Present as locked card |
| 8 | Earnings: available balance, earned and delivered (`ds-earnings.js`) | Live (role limited) | `earn` | Present |
| 9 | Payout account (`settings.js`, section payout) | Live | `pay` | Present |
| 10 | Messages / Inbox, support settings (`inbox.js`) | Live | `msg` | Present |
| 11 | Notifications, All and Unread (`ds-notifications.js`) | Live | `notif` | Present |
| 12 | Plan: current plan, trial days left, choose a plan (`seller-flow.js`, `ds-app.js`) | Live. Changing plan after the trial needs payment: **Gated** | `plan` | Present |
| 13 | Store settings list (`settings.js`) | Live | `set` | Present |
| 14 | Store profile: name, logo, cover, colour, tagline, support email, website, Instagram, TikTok, Facebook | Live | `prof` | Present |
| 15 | Opening hours | Live | `hours` | Present |
| 16 | Returns and exchanges, return window | Live | `ret` | Present |
| 17 | Delivery and pickup: preparation time, pickup address, areas | Live | `deliv` | Present |
| 18 | Analytics (by plan level) | Gated: "not available yet" | `grow` | Present as locked card |
| 19 | Promotions (discounts and offers) | Gated: "not available yet" | `grow` | Present as locked card |
| 20 | Bulk edit and import | Gated: "not available yet" | `grow` | Present as locked card |
| 21 | Hub: check items, consolidate, dispatch, report a problem (`ds-hub.js`) | Live for hub roles | `hub` | Present (role based) |
| 22 | Team: people, roles, waiting for approval, role abilities (`ds-team.js`) | Flag | `team` | Present (flag) |
| 23 | Account (`/me`) and sign-out | Live | `acct` | Present |
| 24 | Seller apply and setup: Your store, About and location, Store page details, Delivery, Payout, Business and policies; verification (`portal.js`, `setup.js`) | Live | `onb` | Present |
| 25 | Shop switch (shopper mode) in the menu (`ds-app.js` when `EV_NATIVE_SELLER`) | Live in app | `nav-1..3` | Present |
| 26 | Admin console and Everneed Store workspace | Live, admin only | none | **Web-only**: desktop admin tool, not a seller feature |
| 27 | Reviews and ratings from shoppers | **Absent** in the portal | `x-reviews` | **Proposed extra** |
| 28 | Share store link and QR | **Absent** | `x-share` | **Proposed extra** |
| 29 | Quick restock (low stock list with one-tap stock) | **Absent** (stock edit exists inside the product editor) | `x-restock` | **Proposed extra** |
| 30 | Earnings history chart and payout calendar | **Absent** (only balance) | `x-earnhist` | **Proposed extra** (needs backend data) |

## Navigation and pull-tab variants (not features)
`nav-1` bottom bar with five tabs and a peek sheet; `nav-2` four tabs plus a centre expressive action button that opens a quick-actions sheet; `nav-3` pull-up menu sheet showing every section (so nothing is hidden behind "More").

## Reading the checklist
Nothing in rows 1 to 25 is dropped. Row 26 stays web-only by design. Rows 27 to 30 are proposals Lenient can accept or reject; none is built or promised. Locked rows (7, 18, 19, 20) are shown locked with the same wording as the web, never as working features.
