import {
  effectiveUnitPrice,
  normalizeCheckoutItems,
  storedChargeAmount,
  type ProductPriceRow,
  type VariantPriceRow,
} from "./checkout-pricing.ts";

const product: ProductPriceRow = {
  id: "product-1",
  store_id: "store-1",
  price: 1000,
};

const variant: VariantPriceRow = {
  id: "00000000-0000-4000-8000-000000000001",
  product_id: "product-1",
  store_id: "store-1",
  price: 1250,
  sale_price: 900,
  sale_starts_at: "2026-12-01T00:00:00.000Z",
  sale_ends_at: "2026-12-03T00:00:00.000Z",
  active: true,
};

Deno.test("checkout item normalization preserves a selected variant ID", () => {
  const items = normalizeCheckoutItems([{
    id: "product-1",
    size: "M",
    qty: 2,
    variant_id: variant.id,
  }]);
  if (items.length !== 1 || items[0].variant_id !== variant.id) {
    throw new Error("Selected variant ID was not preserved.");
  }
});

Deno.test("checkout item normalization rejects malformed variant IDs", () => {
  let rejected = false;
  try {
    normalizeCheckoutItems([{ id: "product-1", qty: 1, variant_id: "not-a-uuid" }]);
  } catch {
    rejected = true;
  }
  if (!rejected) throw new Error("Malformed variant ID was accepted.");
});

Deno.test("checkout item normalization rejects invalid quantities", () => {
  let rejected = false;
  try {
    normalizeCheckoutItems([{ id: "product-1", qty: 0, variant_id: variant.id }]);
  } catch {
    rejected = true;
  }
  if (!rejected) throw new Error("Invalid quantity was accepted.");
});

Deno.test("variant sale price is used only inside its active sale window", () => {
  const now = Date.parse("2026-12-02T00:00:00.000Z");
  if (effectiveUnitPrice(product, variant, now) !== 900) {
    throw new Error("Active variant sale price was not selected.");
  }
  const expired = { ...variant, sale_ends_at: "2026-12-01T00:00:00.000Z" };
  if (effectiveUnitPrice(product, expired, now) !== 1250) {
    throw new Error("Expired variant sale price was still selected.");
  }
  const future = { ...variant, sale_starts_at: "2026-12-03T00:00:00.000Z" };
  if (effectiveUnitPrice(product, future, now) !== 1250) {
    throw new Error("Future variant sale price was selected early.");
  }
});

Deno.test("variant price rejects inactive or cross-product variants", () => {
  for (const invalid of [
    { ...variant, active: false },
    { ...variant, product_id: "another-product" },
    { ...variant, store_id: "another-store" },
  ]) {
    let rejected = false;
    try {
      effectiveUnitPrice(product, invalid, Date.parse("2026-12-02T00:00:00.000Z"));
    } catch {
      rejected = true;
    }
    if (!rejected) throw new Error("Invalid variant relationship was accepted.");
  }
});

Deno.test("saved-card charging uses the immutable checkout-time order total", () => {
  const charge = storedChargeAmount({ total: "123.45", currency: "NGN" }, "GHS");
  if (charge.currency !== "NGN" || charge.amountMinor !== 12345) {
    throw new Error("Saved checkout total was not preserved for charging.");
  }
  const fallback = storedChargeAmount({ total: 10.25, currency: null }, "KES");
  if (fallback.currency !== "KES" || fallback.amountMinor !== 1025) {
    throw new Error("Saved-order currency fallback was not applied.");
  }
});

Deno.test("saved-card charging rejects invalid stored totals", () => {
  for (const total of ["not-a-number", 0, -1]) {
    let rejected = false;
    try {
      storedChargeAmount({ total, currency: "NGN" }, "NGN");
    } catch {
      rejected = true;
    }
    if (!rejected) throw new Error("Invalid saved checkout total was accepted.");
  }
});
