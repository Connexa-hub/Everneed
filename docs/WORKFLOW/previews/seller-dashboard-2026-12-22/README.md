# Seller dashboard previews (Claude A, 22 Dec 2026): for Lenient's approval

**Images only. No dashboard code exists or will be written until Lenient approves these.** Baseline `web-portal` @ `2b1ef7b`; style follows the approved mix (existing emerald tokens, pill buttons, large rounded cards, existing icon set).

- `seller-previews-sample.png`: Overview, Orders, Products; top row light, bottom row dark. Figures are **PREVIEW SAMPLE** (each marked on the image).
- `seller-previews-empty.png`: the same screens in their real zero states, which is what a new seller sees today. No invented numbers.
- `seller-<screen>-<light|dark>-<sample|empty>.png`: the 12 full-size 360 x 780 (2x) images.

## What is preserved
Header (logo, bell, avatar), "Your store" with the Live pill, the four existing counters (Live products, In review, Drafts, Need changes), Add product and All products actions, the plan limits (Free holds 5).
## What is added (layers only)
Earnings hero (Available to withdraw, from the existing earnings data), "Needs your attention" list (orders to confirm, order issues, low stock; honest empty line), plan chip, bottom tab bar (Overview, Orders, Products, Inbox, More), order cards with one clear next action, product rows with stock and status.
## Not final / open
- Headings are drawn in Bricolage Grotesque; the final type is Fraunces once its font commits are on the branch.
- Product photos are neutral tiles here; the build shows real seller photos only.
- Order status names (New, Packed, Shipped, Delivered, Issue) and the action labels will be matched to the existing hub statuses at build time.
- More tab holds Hub, Disputes, Finance, Earnings, Settings (as built in #151).
