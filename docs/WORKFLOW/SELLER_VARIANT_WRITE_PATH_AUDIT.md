# Seller variant write path: audit (Claude 1, 7 Dec 2026)

Scope: how a seller can create, edit and archive rows in `public.product_variants`. Read-only audit of the repo migrations on `codex1/variant-checkout-corrections-20261202` (1159e1c) and of staging `vjiadqygpyebpisxslbx`. Nothing was written to staging.

## Verdict
A **direct table write path exists and is enough for create, edit and archive**. No new RPC is needed to start. Four hardening items are listed as BACKEND REQUESTS below; none blocks the editor, but items V1 and V2 decide what the UI may offer.

## What exists (verified on staging)
| Item | Finding |
|---|---|
| RLS | `product_variants_owner_admin`: FOR ALL to `authenticated`, `is_admin() OR private.owns_store(store_id)` for both USING and WITH CHECK. A seller can insert, update and delete rows of their own store. Public read only for active variants of published, public, live products. |
| Guard trigger | `product_variant_guard` (before insert or update): sets `store_id` from the parent product (the client cannot choose it), blocks changing `product_id`, rejects negative stock unless backorder, stamps `updated_at`. |
| Stock audit | `product_variant_inventory_audit` writes a `product_inventory_movements` row on insert (initial stock) and on every stock change. A direct stock edit is logged with reason `manual_adjustment`. |
| Stock RPC | `seller_adjust_variant_stock(p_variant, p_quantity, p_reason, p_reference)`: owner or admin, row lock, delta not absolute, reason of at least 3 characters, rejects a negative result. |
| Unique keys | `(store_id, lower(sku))` and `(store_id, barcode)`, both partial (only when set). |
| Checks | `price >= 0`, `compare_at_price >= 0`, `sale_price >= 0`, `low_stock_threshold >= 0`, `option_values` must be a JSON object. |
| Rows now | 0 variants on staging. |

## Decisions for the editor (no server change needed)
1. **Create:** `insert` with `product_id`, `sku`, `option_values`, `price`, optional compare-at and sale price, `stock`, `track_stock`, `allow_backorder`, `low_stock_threshold`, `position`. `store_id` is not sent.
2. **Edit:** `update` of price, SKU, options and flags. **Stock on an existing variant is never written directly.** It goes through `seller_adjust_variant_stock` as a delta with a reason, because checkout reserves stock with `stock = stock - qty` and an absolute write from a stale screen would overwrite a sale. Initial stock on a new variant is written on insert.
3. **Archive:** `update active=false`. **The UI never issues DELETE.** On staging the trigger `product_variants_prevent_reserved_delete` from migration `20261202015500` is not applied yet, so a hard delete could orphan a reservation. Archive is also the better seller experience (history and SKUs are kept).
4. **Plan gate:** show the editor only when `seller_product_capabilities().product_variants_enabled` is true; otherwise a disabled card with the reason.
5. Money is entered in naira and stored as the same unit as `products.price`. No plan price, limit or activation rule is touched.

## BACKEND REQUESTS (to Claude 10, for Codex)
| ID | Priority | Ask | Why |
|---|---|---|---|
| V1 | P1 | Apply `20261202015500_variant_checkout_corrective_hardening.sql` to staging (the delete guard and the corrected checkout) before variants become buyable. | Staging does not have `product_variants_prevent_reserved_delete`. Until it does, the UI only archives. |
| V2 | P1 | Unique index on `product_variants(product_id, option_values)` for active rows (or a trigger with a clear message). | Nothing stops two active variants with the same option combination, so a shopper could see two "Red / M" rows. The UI checks duplicates first, but a race or a second client bypasses it. |
| V3 | P2 | Enforce `product_variants_enabled` and a sane per-product cap (the web editor already uses 60) in `product_variant_guard`. | Today the plan flag is only a UI hint; a Free seller with the flag turned off could still insert through the API. |
| V4 | P2 | Rule for a product that has both legacy `sizes/stocks` and active variants. Checkout already requires an option once any active variant exists (`Choose an option for ...`). Confirm that the legacy size picker is hidden on the storefront for such products, and say whether archiving the last variant returns the product to legacy sizes. | The seller editor must tell the seller what shoppers will see. |
| CX-04 link | P1 sec | `anon` holds INSERT, UPDATE and DELETE on `product_variants` (RLS blocks it). Include this table in the privilege clean-up. | Same class as the `disputes` leak. |

## Not tested
Signed-in writes. The seller test accounts and B1/B1.5 are not available to this session, and the owner has not authorized staging writes. Everything below is verified with stubbed Supabase only and is marked that way in the PR.
