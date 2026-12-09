// BUYER-VARIANT-02: prove the selected variant ID survives the buyer cart, Paystack request,
// Edge Function normalization/RPC arguments and SQL order-item persistence contract.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const app = read('../../js/app.js');
const edge = read('../../supabase/functions/paystack/index.ts');
const pricing = read('../../supabase/functions/paystack/checkout-pricing.ts');
const migration = read('../../supabase/migrations/20261202015500_variant_checkout_corrective_hardening.sql');

const grab = (re, label) => {
  const m = app.match(re);
  assert.ok(m, 'js/app.js contains ' + label);
  return m[0];
};
const keys = grab(/var pid=function\(k\)\{[^\n]*sz=function\(k\)\{[^\n]*\};/, 'real cart key helpers');
const helpers = grab(/function lbase\(k\)[\s\S]*?function optIssue\(\)\{[^\n]*\n/, 'real cart line and itm helpers');

const variantId = '00000000-0000-4000-8000-000000000042';
const product = {
  id: 'product-42',
  name: 'Variant contract product',
  price: 1000,
  sizes: ['Red-M'],
  vid: { 'Red-M': variantId },
  vbase: { 'Red-M': 1250 },
  vloaded: true,
};
const ctx = { Ctx: { conv: (n) => n }, cart: { 'product-42~Red-M': 2 }, PR: [product] };
vm.createContext(ctx);
vm.runInContext(
  'var byId=function(id){return PR.filter(function(p){return p.id===id})[0]};' +
  keys + helpers + 'this.buildBuyerLine=itm;',
  ctx,
);
const buyerLine = ctx.buildBuyerLine('product-42~Red-M');
assert.deepEqual(JSON.parse(JSON.stringify(buyerLine)), {
  id: 'product-42', size: 'Red-M', qty: 2, variant_id: variantId,
});

// Execute the actual Edge checkout normalizer from checkout-pricing.ts (strip
// only TypeScript annotations for this Node 20 offline contract test).
const normalizeMatch = pricing.match(/export function normalizeCheckoutItems\(input: unknown\): CheckoutItem\[\] \{[\s\S]*?\n\}/);
assert.ok(normalizeMatch, 'checkout-pricing.ts exports normalizeCheckoutItems');
const normalizeSource = normalizeMatch[0]
  .replace('export function normalizeCheckoutItems(input: unknown): CheckoutItem[]', 'function normalizeCheckoutItems(input)')
  .replace('const item = value as Record<string, unknown>;', 'const item = value;');
const uuidPattern = pricing.match(/const UUID_PATTERN = .*;/);
assert.ok(uuidPattern, 'checkout-pricing.ts defines its UUID validation pattern');
const normalizeContext = {};
vm.createContext(normalizeContext);
vm.runInContext(uuidPattern[0] + '\n' + normalizeSource + '\nthis.normalizeCheckoutItems = normalizeCheckoutItems;', normalizeContext);
const normalizedLines = normalizeContext.normalizeCheckoutItems([buyerLine]);
assert.deepEqual(JSON.parse(JSON.stringify(normalizedLines)), [{
  id: 'product-42', size: 'Red-M', qty: 2, variant_id: variantId,
}]);

// The actual order handler maps cart keys through itm and passes those lines as
// the items field of the Paystack create action (not product-only rows).
assert.match(app, /var items=Object\.keys\(cart\)[^;]*\.map\(itm\)/);
assert.match(app, /Supa\.fn\("paystack",\{action:"create",items:items,/);

// The Edge Function normalizes the buyer-supplied array and forwards the
// normalized objects to the database RPC p_items argument.
assert.match(edge, /normalizeCheckoutItems\(b\.items\)/);

assert.match(edge, /const variantIds = \[\.\.\.new Set\(items\.map/);
assert.match(edge, /const variant: any = i\.variant_id \? variantsById\.get/);
assert.match(edge, /effectiveUnitPrice\(p, variant\)/);
assert.match(edge, /p_user:\s*u\.user\.id,\s*p_items:\s*items/);
assert.match(edge, /create_order_with_(?:snapshot|financial_snapshot_v2)/);
assert.match(edge, /db\.rpc\("create_order",\s*createArgs\)/);

// Runtime normalization above executes the actual checkout-pricing.ts function.

// The corrective SQL migration validates the variant and persists that same
// UUID into public.order_items; DB regression tests exercise the SQL path.
assert.match(migration, /variant_id_ := \(it->>'variant_id'\)::uuid/);
assert.match(migration, /insert into public\.order_items\([\s\S]*?variant_id,variant_sku,variant_options,inventory_reserved\)/);
assert.match(migration, /nullif\(it->>'variant_id',''\)::uuid/);

console.log('variant checkout end-to-end contract passed: buyer line -> Paystack items -> p_items -> order_items.variant_id');
