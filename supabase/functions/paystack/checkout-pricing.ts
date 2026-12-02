export type CheckoutItem = {
  id: string;
  size: string;
  qty: number;
  variant_id?: string;
};

export type ProductPriceRow = {
  id: string;
  store_id: string;
  price: number | string;
};

export type VariantPriceRow = {
  id: string;
  product_id: string;
  store_id: string;
  price: number | string;
  sale_price: number | string | null;
  sale_starts_at: string | null;
  sale_ends_at: string | null;
  active: boolean;
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function normalizeCheckoutItems(input: unknown): CheckoutItem[] {
  if (!Array.isArray(input)) return [];
  return input.map((value) => {
    if (!value || typeof value !== "object") {
      throw new Error("Your cart contains an invalid item.");
    }
    const item = value as Record<string, unknown>;
    const id = String(item.id ?? "").trim();
    const qty = Math.floor(Number(item.qty));
    const size = String(item.size ?? "");
    const variantId = String(item.variant_id ?? "").trim();
    if (!id || !Number.isFinite(qty) || qty < 1 || qty > 50) {
      throw new Error("Your cart has an invalid product or quantity.");
    }
    if (variantId && !UUID_PATTERN.test(variantId)) {
      throw new Error("A selected product option is invalid. Please select it again.");
    }
    return {
      id,
      size,
      qty,
      ...(variantId ? { variant_id: variantId } : {}),
    };
  });
}

export function effectiveUnitPrice(
  product: ProductPriceRow,
  variant?: VariantPriceRow,
  nowMs = Date.now(),
): number {
  if (!variant) {
    const productPrice = Number(product.price);
    if (!Number.isFinite(productPrice) || productPrice < 0) {
      throw new Error("Product price is invalid.");
    }
    return productPrice;
  }
  if (
    !variant.active ||
    variant.product_id !== product.id ||
    variant.store_id !== product.store_id
  ) {
    throw new Error("The selected product option is no longer available.");
  }
  const startsAt = variant.sale_starts_at ? Date.parse(variant.sale_starts_at) : null;
  const endsAt = variant.sale_ends_at ? Date.parse(variant.sale_ends_at) : null;
  const saleStarted = startsAt === null || (Number.isFinite(startsAt) && startsAt <= nowMs);
  const saleNotEnded = endsAt === null || (Number.isFinite(endsAt) && endsAt > nowMs);
  const useSale = variant.sale_price !== null && saleStarted && saleNotEnded;
  const unitPrice = Number(useSale ? variant.sale_price : variant.price);
  if (!Number.isFinite(unitPrice) || unitPrice < 0) {
    throw new Error("Product option price is invalid.");
  }
  return unitPrice;
}

export type StoredOrderCharge = {
  total: number | string;
  currency?: string | null;
};

export function storedChargeAmount(
  order: StoredOrderCharge,
  fallbackCurrency: string,
): { currency: string; amountMinor: number } {
  const currency = String(order.currency || fallbackCurrency || "").trim().toUpperCase();
  const total = Number(order.total);
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new Error("The saved order currency is invalid.");
  }
  if (!Number.isFinite(total) || total <= 0) {
    throw new Error("The saved checkout total is invalid.");
  }
  return { currency, amountMinor: Math.round(total * 100) };
}
