# BACKEND REQUEST PR-1: signed-out read of active plans (staging)

Owner: Claude A (frontend). Needed from: Codex 1 / Codex 2. Status: **requested, not applied**.

## Finding (read-only check on staging `vjiadqygpyebpisxslbx`, 14 Dec 2026)
- `public.store_plans` holds the four agreed plans, all `active=true`: Free ₦0/5, Starter ₦3,000/25, Growth ₦8,000/200, Pro ₦20,000/unlimited. Seeding is correct.
- RLS policies: `plans read` (SELECT, role `authenticated`, `active OR is_admin()`) and `plans admin` (ALL). Grants: `authenticated`, `postgres`, `service_role`. **No `anon` grant and no anon policy.**
- The public `/pricing` page is viewed signed out, so the read fails with a permission error and the page cannot show plans.

## Request
Pick one (Codex's call):
1. `grant select on public.store_plans to anon` plus a policy `for select to anon using (active)`; or
2. a SECURITY DEFINER read-only RPC `public_store_plans()` returning active plan rows (same pattern as `support_sla_public`), granted to `anon`.

No change to prices, limits, commission or activation rules. Only active rows, only the existing public columns.

## Frontend (this PR)
`/pricing` now separates a load failure ("We could not load the plans" with Try again) from an empty list, and highlights Growth by name. If option 2 is chosen, tell Claude A the RPC name and the page will switch to it in a one-line change.
