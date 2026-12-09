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
const keys = grab(/var pid=function\\(k\\)\\{[^\\n]*sz=function\\(k\\)\\{[^\\n]*\\};/, 'real cart key helpers');
const helpers = grab(/function lbase\\(k\\)[\\s\\S]*?function optIssue\\(\\)\\{[^\\n]*\\n/, 'real cart line and itm helpers');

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

// The actual order handler maps cart keys through itm and passes those lines as
// the items field of the Paystack create action (not product-only rows).
assert.match(app, /var items=Object\\.keys\\(cart\\)[^;]*\\.map\\(itm\\)/);
assert.match(app, /Supa\\.fn\\("paystack",\\{action:"create",items:items,/);

// The Edge Function normalizes the buyer-supplied array and forwards the
// normalized objects to the database RPC p_items argument.
assert.match(edge, /normalizeCheckoutItems\\(b\\.items\\)/);
assert.match(edge, /p_user:\\s*u\\.user\\.id,\\s*p_items:\\s*items/);
assert.match(edge, /create_order_with_snapshot/);
assert.match(edge, /db\\.rpc\\("create_order",\\s*createArgs\\)/);

// Runtime normalization is covered by checkout-pricing_test.ts; assert its
// implementation preserves a valid UUID instead of dropping it.
assert.match(pricing, /const variantId = String\\(item\\.variant_id \\?\\? ""\\)\\.trim\\(\\)/);
assert.match(pricing, /\\.\\.\\.\\(variantId \\? \\{ variant_id: variantId \\} : \\{\\}\\)/);

// The corrective SQL migration validates the variant and persists that same
// UUID into public.order_items; DB regression tests exercise the SQL path.
assert.match(migration, /variant_id_ := \\(it->>'variant_id'\\)::uuid/);
assert.match(migration, /insert into public\\.order_items\\([\\s\\S]*?variant_id,variant_sku,variant_options,inventory_reserved\\)/);
assert.match(migration, /nullif\\(it->>'variant_id',''\\)::uuid/);

console.log('variant checkout end-to-end contract passed: buyer line -> Paystack items -> p_items -> order_items.variant_id');
