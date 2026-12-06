# Database contract for the Everneed app and website (live Supabase `zpgasfweaixwsktlueje`)

Snapshot taken **12 Nov 2026** from the live database. This contract applies to the app and website because they are parts of the same Everneed platform and use the shared Supabase backend. The function map records known website and app call sites, with app coverage distinguished as static source evidence versus live/device verification. Do not assume a function is app-integrated merely because it exists in the database.
If you change the database, update this file in the same commit. Status words are defined in `AI_PROTOCOL.md`.

A second database, **staging** (`Everneed-staging`, ref `vjiadqygpyebpisxslbx`), is the development and test environment. It is kept production-compatible at the schema, migration, policy and backend-contract level, while using separate test Auth users and test data. It is not a connection to the live production database. Live is the only database described below. How the two relate, and how a change moves between them, is in `ENVIRONMENTS.md`.

## Current checkout/finance/CX-04 review checkpoint — 3 Dec 2026

- #103 head `27aa8674d17686837aa53e31cab4163a481b6c64`; six original inline findings remain unresolved: NGN/KES item-price precision, reserved-variant deletion/cancellation, Paystack v2 snapshot, buyer `variant_id` forwarding, scoped-offer eligibility, and separate rounding adjustments. Source-head Install/Database `46948411019`, migration-order `46948410890`, Web checks `46947538840` passed; no exact-current-head formal independent approval or end-to-end completion.
- #106 is the canonical variant backend at `1159e1cd018789b84c5448ebb8e44a2a7b9c26e1`; Codex 2 APPROVE `6158298760`, Install/Database PASS `46959578351`, migration-order PASS `46959578150`. The corrective cancellation path restores reserved variant stock exactly once and preserves legacy stock restoration. #119 is closed unmerged/superseded. Two #106 integration threads remain open until integrated and tested in #103: (1) buyer-side variant selection and unchanged `variant_id` forwarding through cart/checkout/Paystack; and (2) saved-card checkout-time amount correction in `supabase/functions/paystack/checkout-pricing.ts` (`PRRT_kwDOVQU7lM6-ZOHf`). Do not claim E2E completion or resolve either thread early.
- #107 card checkout v2 snapshot wrapper and #110 scoped-offer/rounding changes retain earlier source-head approvals/CI, but those do not validate their integration with current #103. #116/#117 exact synthetic integration results still lack CI/review.
- #115–#118 are currently mergeable and refreshed from #103 head. Exact synthetic results: #115 `630b4436ccd9cb3cb3b431ccf4f63dc09fb55dc0`; #116 `e3ad530c2175c2cbe7d8e8fb40ddba0ad64a162f`; #117 `e9e984c4be174e079bbf3895d4ff2bd580c56707`; #118 `631af9e8c6ceb71c3fd973a62f24174ae9f4e3d2`. All four currently have zero workflow runs and zero status contexts; formal independent sync-PR reviews are absent. Do not merge.
- #112 CX-04 current head `946c6fc64a09382aa1406225649338e5373a3a9a` includes global `defaclnamespace=0` client ACL fail-closed checks in preflight, post-mutation verification and read-only postflight, plus rollback-only CI simulation. Prior review states are for an older SHA. Exact-head workflow lookup for `946c6fc64a09382aa1406225649338e5373a3a9a` returns zero workflow runs and zero status contexts; no Android, Install/Database or migration-order run is evidenced for this SHA. A fresh independent exact-head formal review remains outstanding. The 16 `supabase_admin`-owned client default ACL entries are not accepted as residual.
- The privileged CX-04 SQL has NOT been executed. Any execution requires separate explicit owner authorization, verified staging identity and an existing `current_user = 'supabase_admin'` session, followed by independent read-only postflight. B1.5 remains merged but NOT applied.
- No staging migration apply, workflow dispatch, privileged SQL, role grants, provisioning, fixture/order/stock/payment writes or production operations occurred. `main` and production remain untouched.


## Branch and database workflow
- App and website changes are developed together on `web-portal` and released together to `main` through a reviewed pull request.
- Both clients must use the same documented function signatures, status rules, money rules and RLS expectations. Put reusable client helpers in `shared/`.
- Database changes must be committed as numbered files in `supabase/migrations/` before they are applied anywhere. They reach staging only through a manually dispatched, owner-approved `staging-db.yml` workflow, and live by hand with separate owner approval. Update this contract and the project tracker in the same change.
- Verify the Supabase project reference before applying any migration. Never apply a migration to a different project based only on a copied project ID.

## How the app and website talk to the database
- Browser client: `shared/supa.js` (`Supa.get`, `insert`, `patch`, `rpc`, `rpcAnon`, `fn`, `upload`). Public waitlist and guest-support writes use the `public-forms` Edge Function when the page is running against staging. Public anon key in `shared/config.js`, which also holds the staging key and picks one by page address.
- Row Level Security is **on for every public table**. RLS controls rows, but SQL object grants and function EXECUTE privileges are separate controls; review all three. The browser should never receive privileges beyond its intended role and policies.
- Money movement and protected order/store transitions are implemented through privileged database functions and guards. Do not assume every SECURITY DEFINER routine has the same authorization pattern: the live inventory found 84 application routines, 58 SECURITY DEFINER functions, and six SECURITY DEFINER functions with PUBLIC EXECUTE. Their caller checks, ACLs, search paths, and exposed-schema reachability must be reviewed individually. The app and website should use approved RPCs rather than writing protected tables directly.
- Payments: edge function `paystack` (HMAC-verified webhook, `verify_jwt` off by design). Not yet called by the website; app integration must be verified during the app audit.

## Android app call-site audit (static, 12 Nov 2026)

The app is a Capacitor wrapper generated by CI from the root `index.html` and `js/` bundle; an `android/` project is generated during the build and is not committed. The app currently loads `js/config.js` and `js/supa.js`; it does not yet consume the parallel `shared/config.js` / `shared/supa.js` modules. This is a static source audit only: no live account, payment, seller or admin flow has been exercised on a device.

| App surface | Database / function call | Source | Static status |
|---|---|---|---|
| Seller application | `submit_store(p_store)`, `next_slug(p_name)`; reads/writes `stores`, `store_private`, `store_applications`, `product_private`, `notifications` | `js/merchant/merchant.js` | Call sites present; live RLS and real account flow not device-verified |
| Seller catalogue | Reads/writes `products`; updates product review status | `js/merchant/merchant.js` | Basic create/edit/draft/review flow present; multi-image, variants and size-chart editing are not in seller form |
| Admin seller review | `approve_store`, `reject_store`, `suspend_store`, `review_product` | `js/admin-sellers.js` | Call sites present; live admin account and RLS not verified |
| Buyer payment report | `report_payment(order_id, reference, note)` | `js/app.js` | Call site present; end-to-end bank-transfer flow not verified |
| Admin payment confirmation | `admin_confirm_payment(p_order)` | `js/adminx.js` | Call site present; live admin flow not verified |
| Checkout, coupon, cancellation and saved-card actions | Edge function `paystack` | `js/app.js`, `js/cards.js` | Client calls present; provider credentials, webhook and real payment flow not verified |
| Buyer catalogue/store pages | Reads `public_products`, `public_stores`, `product_ratings`, `auto_offers`, `collections`, `settings`, `size_charts`, `reviews` | `js/store.js`, `js/shop.js` | Static reads present; anonymous/authenticated policy behaviour not app-device verified |

Important gap: the seller app currently presents application and product management, but no seller order queue, delivery transitions, earnings ledger or payout history. The admin app has seller/product moderation and basic catalogue/order tools, but hub, refund, dispute and payout operations still need implementation/verification. See `WEB-APP01` and the APP backlog in the project tracker. No migrations were applied as part of this audit.


## Staging-only seller legal and activation controls (migrations 019–023; 12 Nov 2026)

These are newer development contracts applied to **Everneed-staging only**. They are not yet in the live schema and must not be described as live production behaviour.

- policy_documents: country- and locale-specific policy catalogue. Only published and effective documents are readable publicly; authenticated admins can manage policy publication.
- policy_acceptances: immutable account-to-policy-version acceptance evidence. Browser writes are RPC-only through accept_policy(p_document_id,p_country).
- collections: managed seller category catalogue. Migration 023 seeds the initial marketplace categories; the seller wizard reads this table instead of maintaining a separate browser taxonomy. Admins can manage it centrally.
- seller_verification_rules: enabled/required checks per country. Nigeria currently requires phone, identity, face_liveness and business_address. Other markets have no enabled seller rules until configured and approved.
- store_verification_checks: private per-store verification state. Seller can read their own status; only trusted service/provider workflows can write outcomes. No client-side “verified” flag is accepted.
- seller_verification_reminder_state: seven-day per-store/check reminder cooldown to avoid repeated notifications.
- stores.activation_status: separate from application stores.status and store_applications.decision. New/approved stores remain verification_required until the server activation RPC succeeds.
- request_store_activation(p_store): seller-owned RPC; requires admin-approved application and all enabled required checks to be verified and unexpired. It returns the missing checks or marks activation live.
- private.store_live(p_store): public store/product visibility now also requires activation live, current verification and a valid subscription. Official store remains exempt.
- submit_store(p_store): staging override requires explicit acceptance of the latest effective published English regional seller_terms, seller_privacy, marketplace_rules and returns_refunds documents before application submission. Migration 022 closes the stale-version acceptance gap.
- approve_store: admin approval sets application decision approved but resets activation to verification_required; its notification explicitly says verification is still needed. It does not bypass the activation gate.

Staging application evidence: migrations 019–023 are present in Everneed-staging migration history. A catalog check confirmed four enabled required Nigeria checks, separate anonymous/authenticated policy read policies, no anonymous EXECUTE on is_admin(), no authenticated update privilege on stores.activation_status, no seller INSERT on store_verification_checks, and the approval/live-store function definitions enforce the gate. The Supabase security/performance advisor still reports pre-existing findings (for example kv/rate_limits intentionally have no policies; several older RLS initialization-plan and SECURITY DEFINER warnings remain). Review new findings before promotion.

Not yet implemented: customer signup policy acceptance, published legal documents, identity/face/address provider integrations, SMS OTP, secure document submission/review UI, scheduled reminders, plan selection and app parity. Do not promote these migrations to live until the full review and staging tests pass.

## Function map (what exists vs known app and website call sites)

### Stores and products
| Function | Who | App / web surface | Status |
|---|---|---|---|
| `submit_store(p_store)` | seller | Portal > Store setup | PARTIAL (staging 019) |
| `approve_store(p_store, p_note)` | admin | Admin > Applications, Stores (reinstate) | PARTIAL (staging 020: approval no longer bypasses verification) |
| `reject_store(p_store, p_reason)` | admin | Admin > Applications | DONE |
| `suspend_store(p_store, p_reason)` | admin | Admin > Stores | DONE |
| `set_store_terms(p_store, p_commission, p_trusted)` | admin | Admin > Stores (commission, trusted) | TODO |
| `review_product(p_product, p_decision, p_note)` | admin | Admin > Product review | DONE |
| `next_slug(p_name)` | system | used when creating a store | n/a |
| `accept_policy(p_document_id, p_country)` | signed-in customer/seller | Account and seller policy consent | PARTIAL (staging 019; seller application path only) |
| `request_store_activation(p_store)` | seller | Portal > Verification / Make store live | PARTIAL (staging 019; provider integrations pending) |

### Orders, delivery, hub
| Function | Who | Web screen | Status |
|---|---|---|---|
| `my_seller_orders(p_status)` | seller | Portal > Orders list | IMPLEMENTED — staging verified |
| `seller_transition(p_so, p_to, p_payload)` | seller/admin | Portal > Orders (accept, reject, prepare, ready, dispatch/handover) | IMPLEMENTED — staging verified; frontend disabled pending deadline guard |
| `mark_delivered(p_order, p_code)` | seller | Portal > Orders (4-digit delivery code) | TODO |
| `hub_receive(p_so, p_check)` | admin | Admin > Hub board | TODO |
| `hub_consolidate(p_order)` | admin | Admin > Hub board | TODO |
| `dispatch(p_order, p_courier)` | admin | Admin > Hub board | TODO |
| `admin_confirm_payment(p_order)` | admin | Admin > Orders | TODO |
| `cancel_order(p_order, p_reason)` | buyer/seller/admin | Admin > Orders | TODO |
| `order_tracking(p_order)` | buyer | Public tracking page | TODO |
| `create_order(...)`, `confirm_payment(...)`, `confirm_received(...)` | buyer / server | Web checkout (future) | TODO |
| `report_payment(order_id, reference, note)` | buyer | Web checkout, bank transfer (future) | TODO |



### Seller order RPC — staging audit (23 Nov 2026)

**Verified read-only against Everneed-staging `vjiadqygpyebpisxslbx`.**

- `my_seller_orders(p_status text default null)` returns seller-owned released orders and snapshots: order/seller-order IDs, status, route, subtotal, commission, earnings, accept_by, created_at, customer name/city, conditionally phone/address, and items (`id,name,size,qty`). Direct-delivery private contact fields are withheld until accepted or later; hub orders show first name/city only.
- `seller_transition(p_so text, p_to text, p_payload jsonb default '{}')` is SECURITY DEFINER and enforces authenticated caller, throttling, row lock, store ownership/admin, released-payment check, allowed transition, protected delivery/hub transitions, notification, audit and parent-order sync.
- Allowed seller transitions: pending→accepted/rejected/cancelled; accepted→preparing/cancelled; preparing→ready/cancelled; ready→cancelled, or route-specific direct→out_for_delivery / hub→handover_pending. The wider delivery/admin state machine includes handover_pending→at_hub/cancelled, at_hub→consolidated, consolidated→out_for_delivery, out_for_delivery→delivered and issue→ready/at_hub/cancelled (issue is admin-only). Seller RPC blocks direct updates to delivered, at_hub and consolidated.
- Payload: reject requires `reason` length ≥3; direct-dispatch optional `courier_name` max 80, `courier_phone` max 30, `note` max 300. Transition timestamps are set by backend.
- **Not yet verified/implemented:** explicit accept-deadline (`accept_by`) guard within `seller_transition`; seller order-event timeline; frontend actions. Do not enable Accept until the deadline/race behavior is checked and tested.
- No new migration is needed merely to create accept/reject/prepare/ready/handover actions. The frontend can use `Supa.rpcAuth("seller_transition", {p_so, p_to, p_payload})` after the deadline hardening.

### Money
| Function | Who | Web screen | Status |
|---|---|---|---|
| `store_balance(p_store)` | seller/admin | Portal > Earnings | TODO |
| `release_earnings()` | scheduled | not scheduled yet, see below | BLOCKED |
| `record_payout(p_store, p_amount, p_reference, p_period)` | admin | Admin > Payouts | TODO |
| `refund(p_order, p_seller_order, p_amount, p_reason)` | admin | Admin > Refunds | TODO |
| `choose_plan(p_plan)` | seller | Portal > Plan | TODO |
| `apply_rental_payment(...)`, `apply_rental_payment_for(...)` | seller/server | Portal > Plan, Admin > Rentals | TODO |
| `expire_rentals()` | scheduled | not scheduled yet | BLOCKED |
| `redeem_offer(p_id)` | buyer | Web checkout (future) | TODO |

### Support and chat
| Function | Who | Web screen | Status |
|---|---|---|---|
| `chat_start`, `chat_send`, `chat_read`, `chat_set`, `chat_escalate` | members | Inbox (all roles), store chat page | DONE |
| `support_guest_open`, `support_guest_ping`, `support_guest_close` | server only (`service_role`) | `public-forms` Edge Function, after Turnstile for open | PARTIAL (staging; secret pending) |
| `support_sla_public`, `support_tier`, `store_reply_stats` | anyone / system | Support widget, store pages | PARTIAL (verify each in `chat.js`) |
| `support_sla_sweep()`, `chat_triage()` | scheduled / trigger | not scheduled yet | BLOCKED |

### Website
| Function | Who | Web screen | Status |
|---|---|---|---|
| `join_waitlist(...)` | server only (`service_role`) | `public-forms` Edge Function, after Turnstile | PARTIAL (staging; secret pending) |

### Public RPC security controls (migration 016; staging verified, production pending owner approval)
- Guest support RPCs validate visitor IDs consistently (20–64 URL-safe characters); the frontend currently generates 24 random bytes with Web Crypto and keeps the identifier out of URLs.
- Guest session creation, heartbeat and close calls are rate-limited by the Supabase-provided `X-Forwarded-For` request header. Waitlist joins are limited by both client IP and normalized email. Limits are transaction-serialized to prevent concurrent-request races.
- Rate-limit identifiers are keyed pseudonyms using a random pepper held in the RLS-protected `kv` table; raw IP/email values are not persisted in `rate_limits`.
- Migration 018 revokes direct `PUBLIC`, `anon` and `authenticated` EXECUTE on `join_waitlist` and all three guest-support write RPCs; only `service_role` can call them. The browser must call `public-forms`; once `TURNSTILE_SECRET_KEY` is configured, it validates Cloudflare Turnstile for waitlist and guest-open requests before invoking the RPCs. Guest ping/close are proxied through the same Edge Function and require the unguessable visitor ID. The two aggregate-only read RPCs remain public.
- Closed guest sessions cannot be reopened using the same identifier. Guest ping/close calls cannot mutate malformed identifiers.
- The two public SECURITY DEFINER aggregate-read warnings (`support_sla_public`, `store_reply_stats`) are intentional. The four write-oriented guest/waitlist RPCs are no longer directly executable by API roles after migration 018.

### Authenticated SECURITY DEFINER audit and hardening (migration 017; staging verified 12 Nov 2026)
- A read-only first-pass audit covered all 38 public SECURITY DEFINER routines executable by `authenticated`, including the six intentional public/anonymous endpoints.
- Migration 017 pins every one of those routines to an empty `search_path`; their referenced tables and helper functions are schema-qualified. No function ACLs were broadened.
- `chat_start` now requires an attached order to contain the selected store as a seller and bounds chat subject/first-message input.
- `hub_receive` now requires exactly one valid check result per order item and rejects duplicate, unknown, extra or missing item IDs.
- `support_sla_sweep` now distinguishes authenticated JWT callers from service-role/cron invocations; authenticated calls require admin status even if the JWT subject is absent.
- Regression tests cover cross-store order/chat binding, duplicate hub checks, malformed authenticated claims, seller denial of an admin payout RPC, empty search paths, and explicit function grants.
- Migration 017 applied successfully to staging in workflow run `43244981357`. Its regression tests passed in run `43245491269`; catalog verification confirmed 38/38 empty search paths and zero PUBLIC EXECUTE. Production remains untouched pending explicit owner approval.

### Helpers (used by policies and other functions, not called from the browser)
`is_admin`, `my_role`, `on_signup`, `rate_hit`, `chat_member`, `chat_guard`, `chat_escalate_core`, `cancel_order_for`, `confirm_received_for`, `support_sla_minutes`, `run_scheduled_jobs`.

## Tables (all have RLS on)
Policy counts in brackets.

- **People and stores:** `profiles` (2), `stores` (5), `store_private` (3), `store_applications` (3), `store_subscriptions` (1), `store_plans` (2), `store_payments` (1)
- **Catalogue:** `products` (6), `product_private` (3), `collections` (2), `size_charts` (2), `banners` (2), `offers` (2), `reviews` (4), `cards` (2)
- **Orders:** `orders` (2), `seller_orders` (1), `order_items` (1), `order_item_fees` (1), `order_secrets` (1), `deliveries` (1)
- **Money:** `ledger_entries` (1), `payouts` (1), `refunds` (1), `disputes` (2)
- **Support:** `conversations` (2), `conversation_members` (1), `messages` (1), `canned_replies` (2), `support_queue` (1), `support_rules` (1), `support_settings` (1)
- **System:** `notifications` (2), `audit_log` (1), `settings` (3), `waitlist` (1), `kv` (0), `rate_limits` (0)

`kv` and `rate_limits` have RLS on with no policies on purpose: only privileged functions touch them. Migration 016 stores a random rate-limit pepper in `kv`; API roles cannot read it. Public rate-limit subjects are keyed pseudonyms, not raw IP addresses or email addresses.

### Public views
`public_stores`, `public_products`, `public_reviews`, `product_ratings`, `auto_offers`. All five currently have `security_invoker=true`, so view queries use the caller's privileges/RLS rather than bypassing base-table RLS. Their selected columns and joins are recorded in `docs/WORKFLOW/schema_snapshot/views-storage-sequences.json`; continue to review exposed fields whenever a view changes.

## Migration log
Repo folder: `supabase/migrations/`. **Files replay in plain filename order, which is the only order the Supabase CLI uses.** **Next new repository migration number: 034.** Staging migration ledger verified through 033 on 16 Nov 2026.

| File | Recorded version | In repo | Applied to staging / live |
|---|---|---|---|
| `000_baseline` | 20261029014653 | yes (see note) | yes |
| `001_remove_cj` | 20261029014658 | yes (see note) | yes |
| `002_hotfix` | 20261029014913 | yes (see note) | yes |
| `0030_multivendor_foundation` | 20261029044105 (`multivendor_foundation`) | **yes, recovered 12 Nov 2026** | yes |
| `0031_multivendor_function_grants_hardening` | 20261029044131 | **yes, recovered 12 Nov 2026** | yes |
| `003_remove_unrecorded_multivendor` | 20261029081939 | yes (see note) | yes |
| `0040_signup_profile_fields` | 20261029134730 (`signup_profile_fields`) | **yes, recovered 12 Nov 2026** | yes |
| `004_marketplace_core` to `010_seller_helpers` | 20261029184309 to 20261102105101 | yes (see note) | yes |
| `011_plans_and_limits` | 20261104011326 | **yes, recovered 12 Nov 2026** | yes |
| `012_support_chat_and_waitlist` | 20261111073217 | **yes, recovered 12 Nov 2026** | yes |
| `013_support_chat_hardening` | 20261111073234 | **yes, recovered 12 Nov 2026** | yes |
| `014_chat_start_official_store` | 20261111073320 | **yes, recovered 12 Nov 2026** | yes |
| `015_support_sla_public` | 20261111073610 | **yes, recovered 12 Nov 2026** | yes |
| `016_public_rpc_security_hardening` | 016 (repo sequence) | **yes, added 12 Nov 2026** | **staging only; live not applied** |
| `017_authenticated_rpc_boundary_hardening` | 017 (repo sequence) | **yes, added 12 Nov 2026** | **staging applied and regression-tested; live not applied** |
| `018_turnstile_public_rpc_boundary` | 018 (repo sequence) | **yes, added 12 Nov 2026** | **staging applied; ACL regression passed; live not applied** |
| `019_regional_policy_and_store_verification_gate` | 019 (repo sequence) | yes | **staging only; live not applied** |
| `020_regional_policy_rls_and_approval_hardening` | 020 (repo sequence) | yes | **staging only; live not applied** |
| `021_policy_document_public_read_hardening` | 021 (repo sequence) | yes | **staging only; live not applied** |
| `022_require_latest_seller_policy_acceptance` | 022 (repo sequence) | yes | **staging only; live not applied** |
| `023_seed_managed_seller_categories` | 023 (repo sequence) | yes | **staging only; live not applied** |
| `024_storefront_public_details` | 024 (repo sequence) | yes | **staging only; live not applied** |
| `025_storefront_details_seller_grant` | 025 (repo sequence) | yes | **staging only; live not applied** |
| `026_payment_lifecycle` | 026 (repo sequence) | yes | **staging only; live not applied** |
| `027_payment_checkout_snapshot` | 027 (repo sequence) | yes | **staging only; live not applied** |
| `028_payment_attempt_rpc` | 028 (repo sequence) | yes | **staging only; live not applied** |
| `029_payment_recovery_worker` | 029 (repo sequence) | yes | **staging applied 16 Nov 2026 by former automatic workflow; live not applied** |
| `030_payment_recovery_context` | 030 (repo sequence) | yes | **staging applied 16 Nov 2026; live not applied** |
| `031_stale_payment_attempt_recovery` | 031 (repo sequence) | yes | **staging applied 16 Nov 2026; live not applied** |
| `032_legacy_payment_rpc_search_path` | 032 (repo sequence) | yes | **staging applied 16 Nov 2026; live not applied** |


**How the eight missing files were recovered.** Supabase keeps the exact SQL of every applied migration in `supabase_migrations.schema_migrations.statements`. The eight files above were read from there (read-only `select`) and written out unchanged. They are the real historical SQL, not a reconstruction. Integrity check: each file's size equals the stored length (plus one trailing newline where the original had none), for example `012` is 31,643 characters stored and 31,651 bytes in the file because of two multi-byte `••••` characters.

**Why `0030`, `0031` and `0040`.** Three of the live records never had a number. They first got letter names (`002a`, `002b`, `003a`), but the Supabase CLI only applies files named `digits_name.sql` and silently skips the rest, which would have dropped `signup_profile_fields` from any rebuild. Digits-only versions fix that: `0030` and `0031` sort after `002_hotfix` and before `003_remove_unrecorded_multivendor`, and `0040` sorts after `003_` and before `004_`. The new files are byte-for-byte copies of the old ones (identical git hashes). The `Migration files` check (`.github/workflows/migrations-check.yml`) fails a push if any file name would be skipped, if two files share a version, or if the first 19 do not replay in the live order.

**`003` removes what `0030` and `0031` create.** `003_remove_unrecorded_multivendor` drops the stores, orders and helper functions that `0030` built, because they had been added to the live database without files. Replaying all three reproduces live exactly.

**Note on `000` to `010`.** These files were already in the repo, but each is **larger** than the SQL stored live (for example `000` is 12,644 bytes in the repo against 11,616 characters stored). The likely cause is header comments added later, but this has not been confirmed line by line. They are not proven identical to what was applied. See `WEB-F07b`.

**What is still not proven.** Having the files is not the same as a working chain. The first real replay on an empty database is the staging run (`staging-db.yml`, see `ENVIRONMENTS.md`), together with the local replay in the CI `Database tests` job. Neither has reported on the 19-file chain yet. That is `WEB-F07b`. A replay must never be run against the live project. `docs/WORKFLOW/MIGRATION_RECOVERY.md` has the forensic evidence; `shared/sql/011_website_sync.sql` is an older partial copy and is superseded by `012`.

## Baseline recovery evidence added (12 Nov 2026)

The following read-only snapshots are now tracked under `docs/WORKFLOW/schema_snapshot/`:

- `columns.json`, `constraints.json`, `policies-and-indexes.json`: table-column metadata, constraints, indexes, RLS policies, and RLS flags.
- `views-storage-sequences.json`: five view definitions and security-invoker options, six storage-object policies, and three application-owned sequences.
- `routine-and-grant-metadata.json`: metadata for 84 routines, 939 table/view grant rows, schema-usage facts, function ACLs, and search-path settings (function bodies excluded).
- `default-privileges.json`: public-schema default privileges and sequence grants. Current defaults grant broad table privileges and function EXECUTE to client roles; do not reproduce without security review.
- `triggers-and-trigger-functions.json`: nine non-internal trigger definitions and their trigger-function bodies.
- `auth-dependencies.json`: the application-owned `auth.users` signup trigger and `public.on_signup()` dependency.
- `advisor-findings.json`: current Supabase security/performance advisor output; see `docs/WORKFLOW/SUPABASE_ADVISOR_REVIEW.md` for interpretation.
- `support-config-seed.json`: 16 non-personal support configuration seed candidates; the closed operational support-queue record is deliberately excluded.

The preliminary routine security review is in `docs/WORKFLOW/ROUTINE_SECURITY_REVIEW.md`. It is a review checklist, not a security certification. The live project remains unchanged.

## Live facts that matter
- Core commerce tables currently have 0 profiles, 0 products, and 0 orders; this does **not** mean the whole database is empty. Support/configuration data exists: `support_settings` (1), `support_rules` (8), `support_queue` (1), and `canned_replies` (7). A read-only review identified 16 non-personal configuration records as baseline seed candidates (1 SLA settings row, 8 rules, 7 canned replies). The one support-queue row is closed operational state: preserve it in the live project, but do not seed that transient record into a clean database. No admin account exists yet (`WEB-F11`).
- Extensions `pg_cron` and `pg_net` are **not installed**, so nothing runs on a schedule (`WEB-F09`). The functions that need a schedule: `release_earnings`, `expire_rentals`, `support_sla_sweep`, `run_scheduled_jobs`.
- Security advisor: leaked-password protection is off (`WEB-F10`, owner dashboard setting).
- Edge function: `paystack` v4, ACTIVE.
- Storage bucket used by uploads: `media` (public read, 5 MiB maximum, JPEG/PNG/WebP/GIF). Public read does not imply public write; the six `storage.objects` policies are recorded in `docs/WORKFLOW/schema_snapshot/views-storage-sequences.json`. It is not yet confirmed that the migration files create this bucket; the staging run will show it.
- The three seed sets (plans in `011`, support rules and canned replies in `012`) are inserted by the recovered migrations themselves, guarded by `where not exists`, so a fresh chain re-creates them.

## How to add a database change
1. Read the table or function you are changing in the live database first.
2. Number it **034** or higher (029 is applied to staging; 030–033 are in the repository but not yet applied to staging). Digits, underscore, name, `.sql`.
3. Push it to `web-portal` for CI only. The `Database tests` job replays it locally. Staging application requires manual workflow dispatch with the explicit `APPLY` input (default `NO`) and owner approval; run the security advisors and compare the result with the intended schema/security contract.
4. Commit the reviewed migration and update this contract and the project tracker in the same PR.
5. Apply to the live `Everneed01` project only after explicit approval, then verify the result and record the applied migration. Never use the production database to test a reconstructed baseline, and never run `supabase db push` against live.


## Public seller storefront details (migration 024; staging rollout pending)

The seller application now captures a structured `stores.storefront_details` JSON object for information intended to appear on the public store page: support email, website/catalogue URL, WhatsApp business contact, Instagram/Facebook/TikTok links, opening hours, returns/exchange summary and shopper-facing delivery information. The migration adds an 8 KiB size guard. The seller identity form saves these details alongside the store name, tagline, description, logo and cover.

Do not put identity numbers, verification evidence, private phone numbers, payout details or registration-address evidence in `storefront_details`. Those belong in private tables and provider-controlled verification workflows. Migration 024 applied successfully to Everneed-staging in workflow run `43298465772`. Production remains unchanged.


## Migration and payment baseline correction — 16 Nov 2026

This contract's live database snapshot remains dated 12 Nov 2026 and must not be mistaken for a fresh production catalog inspection. A read-only check of the separate `Everneed-staging` project (`vjiadqygpyebpisxslbx`) confirms migration history through version `033`, including newly applied migrations `030`–`033`. CI run `43799090404` passed the full local migration replay and SQL test suite. A separate post-apply read-only catalog check confirms the finance journal tables and payment recovery claim RPCs exist, with 96 seeded chart-of-account rows (16 per supported currency). The next new repository migration number is `034`. The live project (`zpgasfweaixwsktlueje`, Supabase project name `Everneed01`) was not queried or changed in this reconciliation.

Staging Edge Function inventory on 16 Nov reports `public-forms` ACTIVE v3 and `paystack` ACTIVE v1. The GitHub Paystack source on `web-portal` includes newer retry acknowledgement logic, but that source has not been deployed to staging. The branch and latest CI status are recorded in `ENVIRONMENTS.md`. Never infer deployed Edge Function source version from GitHub source alone.


## Fast seller settlement — verified baseline and approved policy (16 Nov 2026)

The owner has approved prompt seller settlement eligibility after verified delivery when no return/refund or dispute blocks the affected seller package or amount. There is no arbitrary multi-day holding period in the target policy. Actual transfer completion remains provider- and bank-dependent.

Current implementation constraints:
- `seller_orders` is the seller-package accounting unit. `private.deliver()` currently marks all active seller orders for a parent order delivered together, and `deliveries.order_id` is unique. This matches the current single consolidated parcel flow; it does not support independent delivery proof for different seller packages.
- `refunds` and `disputes` may be linked to a seller order; a null seller-order link represents an order-wide case.
- Existing `public.refund()` performs local ledger bookkeeping and marks a refund processed without confirming a Paystack Refund API result. Do not treat that status as provider-confirmed customer refund completion.
- Existing `public.record_payout()` records an admin-entered payout and a seller-ledger entry. It does not initiate or verify a bank transfer.
- Existing `public.release_earnings()` still uses the three-day `payout_hold_days` setting and does not check active refunds/disputes. Do not schedule or rely on this legacy function as the approved fast-settlement implementation.
- Migration 033 adds an immutable balanced journal foundation but does not map seller subledger events or implement settlement/payout orchestration. It is now applied to staging; it still does not map seller subledger events or implement settlement/payout orchestration.
- Paystack collection verification is implemented; seller recipient creation, transfers, transfer webhooks and payout reconciliation are not yet implemented or provider-approved.

Next engineering work must follow `docs/PRODUCT/FAST_SELLER_SETTLEMENT_SPEC.md` and `docs/WORKFLOW/FINANCE_LEDGER_PHASE_3_AUDIT.md`. No production schema or live transfer was changed or authorised by this decision.


## Staging rollout correction — 16 Nov 2026

Earlier statements in this contract that migrations 030–033 were pending are superseded. A fresh Supabase read-only migration-ledger query confirms Everneed-staging now records 030, 031, 032 and 033. Catalog checks confirm `private.finance_accounts`, `private.finance_journals`, `private.finance_journal_lines`, `private.payment_attempts`, `public.claim_provider_event_recovery(...)` and `public.claim_stale_payment_attempt_recovery(...)` exist. The seeded finance chart contains 96 rows (16 for each of NGN, GHS, KES, ZAR, GBP and USD). No finance journal transactions or payment-attempt rows exist yet. CI fixture-based Phase 2 checks were not rerun directly on the persistent staging database. Production was not queried or changed.


## Seller entitlement and verification migrations — 17 Nov 2026

Everneed-staging (`vjiadqygpyebpisxslbx`) now records the seller entitlement sequence:
- `20261116201132_seller_onboarding_entitlements_and_quotas`
- `20261116201843_seller_product_quota_trigger_privilege_fix`
- `20261116233544_free_entry_defaults_and_trial_assignment`
- `20261116233953_ng_seller_checks_commercial_tier_activation`

The Free/Entry tier and its free trial are active with 5 active products and 2 new product listings per seller-local calendar day. The four enabled Nigerian seller checks are classified as commercial storefront-verification requirements: Free and Starter do not require them to activate; Growth and Pro retain their plan verification requirement. This does not waive separate payment-provider, AML/KYC, wallet, virtual-account or payout eligibility checks. Staging only; production is untouched.

For new migrations, use the exact timestamp version assigned by the staging migration tool and keep the repository filename, staging ledger and `.github/workflows/migrations-check.yml` replay list identical. After applying a staging migration, commit its SQL file and update the replay list and relevant contracts/tracker. Do not invent a different timestamp for the same applied migration.


## Seller message notification contract — staging migration 20261119024723

- Existing chat_triage_ai already writes a generic notification for each non-muted conversation participant except the sender. The new zzz_chat_notification_contract AFTER INSERT trigger runs after it and upgrades that row without creating duplicates.
- Notification kinds: store conversations message_customer; seller-to-Everneed/admin conversations message_everneed; support conversations message_support.
- Payload now includes url: /inbox/<conversation UUID>, conversation_id, and backward-compatible conversation plus conversation kind.
- The notifications table is added to supabase_realtime; notifications RLS remains enabled and owner/admin SELECT policy remains in force. API roles cannot INSERT notifications directly.
- Regression assertions are in supabase/tests/036_seller_message_notification_contract_checks.sql. Both structural tests 036/037 passed on staging, and a transaction-wrapped integration smoke test exercised store, Everneed and support message notifications plus deep-link payloads; fixtures were rolled back. Push delivery and seller notification preferences remain unimplemented.


- Follow-up migration `20261119024825_chat_notification_trigger_acl` revokes EXECUTE from PUBLIC, anon and authenticated on the trigger-only SECURITY DEFINER helper; regression test 037 asserts API roles cannot call it directly.


## Rich product catalogue foundation — staging migrations 20261119030341 and 20261119030531

- Added backwards-compatible product detail fields and structured category attributes, product variants/private variant data, product media, quantity price tiers, product relationships and inventory movement audit table.
- Added category tree metadata with three-level depth and cycle prevention; seeded 47 category attribute definitions across existing categories. All seed attributes remain optional until admin configures requiredness.
- RPCs: `seller_product_category_schema`, `seller_product_capabilities`, `seller_adjust_variant_stock`. Stock adjustment is audited. Product submission validates category-required attribute presence and basic data types.
- Plan feature flags seeded: variants and category attributes for all tiers; bulk/CSV/promotions/reports Growth and Pro; analytics none/basic/advanced; inventory alerts Starter+; team seats 1/2/5. Prices and existing product limits are unchanged. These flags are not proof that bulk, CSV, promotions, analytics or team workflows exist.
- RLS enabled on all new tables; seller owner/admin management and public read on published, visible, live and schedule-eligible product content. Private cost/supplier data is owner/admin only.
- Regression test 038 passed on staging inside a rollback transaction. CI includes the test. Product variants are not yet wired into checkout/order_items; price tiers not yet applied at checkout; media upload storage, bulk tools, multi-location inventory, promotions, analytics and team-seat enforcement remain pending.


- Admin store-context RPC `admin_store_workspace_context(p_store)` is admin-only. It returns selected store/owner/subscription, full admin capability override, counts, and honest module-readiness markers. The official store can be selected explicitly. Variant checkout, uploads, bulk/import/export, promotions, analytics, team management and multi-location inventory are marked pending rather than presented as ready.

- Follow-up migration `20261119030905_inventory_movement_reference_and_legacy_stock_audit` adds references to variant movement records and audits legacy `products.stock` initial/adjustment changes as well. Test 038 now validates both stock models and reference preservation.

- Migration `20261119031033_product_editor_mode_entitlement` explicitly keeps advanced product fields available on all tiers. Free/Starter use `product_editor_mode='guided'`; Growth/Pro use `full`. This is UI guidance, not a schema-field lock. Regression test 038 verifies the Free seller's capability RPC.

- Internal catalogue SECURITY DEFINER trigger helpers are revoked from PUBLIC/anon/authenticated by migration `20261119031258_product_catalog_trigger_acl_hardening`; test 038 checks the ACL and then exercises the triggers through the normal insert/update path.

## Universal Access B1 foundation — 2026-11-29

Migration: `20261129070000_universal_access_catalog_and_my_access.sql`
PR: #49 — `codex/universal-access-phase-b1`

Applied to staging: NO — 20261129070000_universal_access_catalog_and_my_access

B1 establishes the fixed permission catalogue, initial role templates, scoped role assignments table, database role-template assignment guard, and read-only `public.my_access()` context introspection.

- Platform and store contexts remain isolated; partner contexts use explicit partner scope.
- `my_access()` returns canonical `scope_id` and `scope_name`; store contexts also expose `store_id` and `store_name` compatibility aliases.
- Protected `platform_owner` and `store_owner` templates are non-assignable through ordinary assignment writes. Template activity and role/plane/scope consistency are checked by database guards.
- Access catalogue and assignment tables are not directly exposed to anon/authenticated clients. `my_access()` is executable by authenticated callers only.
- The migration intentionally restores the existing baseline `USAGE` grant on schema `private` to anon, authenticated and service_role. This preserves existing storefront RLS and trigger helper behavior; it does not grant client execution on the new private guard functions.
- `my_access()` is context discovery only. It is not an authorization substitute. Protected RPCs and RLS policies must independently enforce live membership, permission, resource ownership, scope and state.
- No roles are auto-assigned. The separate B1.5 follow-up owns privileged, audited, idempotent role provisioning and its no-self-grant/cross-plane tests.
- Test 039 covers catalogue, role-template protection, scope consistency, ACLs, context shape, legacy compatibility and no automatic role assignment. The `Database tests` workflow explicitly runs test 039 before the Phase 2 suite.

The migration filename is later than the verified Everneed-staging migration head `20261128060724_admin_order_directory_indexes`. This is a repository restamp only. Do not apply it until the refreshed PR has passed required CI and the staging migration gate is authorized. Production remains untouched.

## Universal Access B1.5 — staging QA access provisioning

Migration: `20261129140000_universal_access_qa_provisioning_b15.sql` (integrated in open PR #91; merge pending independent Codex 1 review of the combined stack).

Applied to staging: NO — 20261129140000_universal_access_qa_provisioning_b15

- Adds an internal audit table and trigger for role-assignment grants, revocations, changes and row deletion (recorded as a revoke event using OLD values). The audit table is not directly readable or writable by client roles or service_role; the SECURITY DEFINER trigger writes under its owner. A guard rejects audit-row UPDATE/DELETE. The UUID primary key uses no sequence.
- Adds `private.provision_staging_qa_access()`, an idempotent, fixed-allowlist operation executable by `service_role` only. It accepts no user IDs, role names or scopes from a caller.
- Fixed staging assignments: `qa.admin01` receives `platform_operations` and `platform_reviewer`; `qa.support01` receives `platform_support`; `qa.dispatch01` receives `platform_dispatcher`; `qa.logistics01` receives `platform_logistics_supervisor`. Grants expire at 2027-01-01 UTC.
- Buyer accounts remain customer accounts. Seller accounts are not given a fabricated store scope; their store-owner context is derived only from actual `stores.owner_id` ownership after store creation.
- Migration replay does not provision accounts automatically. After the B1 and B1.5 migrations are approved and applied to Everneed-staging, invoke the function once using the staging service-role execution path, then verify `my_access()` through authenticated sessions. Do not call on production.
- Audit actor attribution separates the acting principal (`actor_id`, sourced only from `auth.uid()`) from the original grantor (`grantor_id`, sourced from the assignment row). Missing invoker identity is marked unknown rather than misattributed to the grantor. The fixed QA provisioner uses a transaction/backend-scoped private capability row that only its SECURITY DEFINER owner can create; service_role and client roles have no access, and caller-controlled custom GUCs are ignored. Test 059 attempts GUC spoofing, proves the trigger owner can write under SECURITY DEFINER while service_role cannot access the audit/context tables, and exercises grant/change/revoke/delete, no-op suppression, immutable history, idempotency, fail-closed behavior and rollback. This is a disposable staging QA bootstrap, not a general staff-management API or production grant path.


### B1.5 integration status — 2 Dec 2026
- PR #96 audit remediation is merged into PR #91 at `992c655410e3e7d29907c4245bc27bad37115a7a`; Codex 1 approved exact #96 head `fa0a5cf6d9df07138b90b56d967ea91e476c783e` (review `6138568133`). That review is complete; no repeat review is required because the remediation commit is unchanged.
- Prior implementation checkpoint: `8b705fa05919e83543ce2c2b2b59ad39de4faa55`; base `web-portal` `73f68a8e6767e5ecf5a18d428cbf5484efeb5545`; 40 commits ahead / 0 behind. Its required checks incl. 039/059 passed. Subsequent commits are documentation-only; the live PR metadata/comments carry the exact current SHA and current-head CI. Avoid hardcoding a self-referential head SHA in this contract.
- Exact-head CI: Install and test PASS; Database tests incl. test 059 PASS; Names and order PASS; Cloudflare Pages PASS. APK and CodeRabbit skipped as expected. Codex 2 integration approval is recorded; Codex 1's independent review of combined PR #91 remains the merge gate.
- No migration apply, service-role provisioner invocation, role grants, fixture/order/stock/payment writes or production changes have occurred. Staging remains explicitly NOT applied.


### Staging pending-migration reconciliation — 2 Dec 2026
A fresh read-only `list_migrations` check on Everneed-staging (`vjiadqygpyebpisxslbx`) shows the applied ledger ends at `20261128060724_admin_order_directory_indexes`. Comparing the 82 applied ledger entries with the 61 repository migration files at PR #91 identifies five repository files not yet applied, in this order:
1. `20261123030000_official_store_public_visibility.sql`
2. `20261123040000_authenticated_rpc_acl_final_hardening.sql`
3. `20261123050000_restrict_seller_catalog_rpcs.sql`
4. `20261129070000_universal_access_catalog_and_my_access.sql` (B1)
5. `20261129140000_universal_access_qa_provisioning_b15.sql` (B1.5)

The first three are prerequisites in the repository migration sequence and cannot be omitted from a staging pending-list review. Any earlier authorization naming only B1 and B1.5 is narrower than this discovered batch and is insufficient to dispatch the workflow. Obtain explicit owner authorization for the exact five-file ordered batch before staging apply. No apply, workflow dispatch, role grant or provisioner invocation has occurred. Production remains untouched.


### Staging migration source parity — 2 Dec 2026
A read-only comparison reports 82 staging migration-ledger rows and 61 repository SQL files. Five repository migrations are pending in the order recorded above. Conversely, 26 already-applied staging versions have no same-version repository file. Their exact SQL remains recoverable from `supabase_migrations.schema_migrations.statements`; a read-only query confirmed a stored statement for each. Until the 26-version source mapping is reconciled (or exact files recovered and replay-tested), the repository cannot be described as a complete staging-equivalent migration history. Codex 1 owns source/history reconciliation; Codex 2 coordinates integration. No staging dispatch/apply is authorized.
