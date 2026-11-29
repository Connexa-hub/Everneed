# Everneed AI protocol
**Canonical collaboration rules | Owner direction updated 29 Nov 2026**

Read `PROJECT_STANDARD_AND_ROADMAP.md`, `AI_COORDINATION_STANDARD.md`, `BACKEND_ONLY_ROADMAP.md`, and the current `WEBSITE_TRACKER.md` before acting. Detailed accepted contracts and migrations remain authoritative for implementation details.

## 1. Branch, safety and workflow
- Development/integration branch is `web-portal` for both app and website. Release branch is `main`. Never create an app-only branch, force-push, or edit production directly.
- Pull latest before work and before commit; inspect recent commits and relevant docs. If production hotfixes are missing from development, bring them back through a reviewed PR.
- Claim one task in the tracker with ID, status, owner and branch before starting. Do not overlap claims.
- One focused commit per concern; read the file first and use current SHA. No broad rewrites or mass formatting.
- Migrations: repository migration first, staging apply/test, DB_CONTRACT change log. No undocumented DB changes.
- All tests and fixtures on Everneed-staging (`vjiadqygpyebpisxslbx`). Production `zpgasfweaixwsktlueje` and real users/data remain protected. Production release/migration requires owner approval.
- Never commit secrets, private keys, keystores or service-role keys.

## 2. Team boundary and integrators
**Claude 1–9** are specialist frontend builders. **Claude 10** remains the master planner/coordinator, product/design strategist, cross-agent reviewer, QA lead and end-to-end integrator. Claude 10 coordinates the nine builders and cannot override owner decisions.

**Codex 1 and Codex 2 are both full-stack contributors and integration reviewers.** They may receive and execute tasks from one another or Claude 10; own frontend and backend implementation; review frontend-agent and Codex PRs; fix integration issues; and merge approved PRs into `web-portal` after independent review and required CI checks pass. Codex 2 is not merely a fallback coordinator. Coordinate task claims and avoid overlapping ownership. Backend work includes database/schema/migrations, RLS, RPCs, Edge Functions, payment/finance/order/logistics rules, server-side permissions, backend CI, contracts and staging verification.

Frontend agents continue to own their assigned UI lanes. They must not independently alter schema, migrations, RLS, functions, payment logic, CI database workflows or backend contracts without an explicit Codex handoff.

## 3. Standards
- Backend is authority. UI gating is not security. Deny by default; check live membership, resource ownership/scope, permission and state at each protected server operation.
- Platform and store planes are isolated; logistics contexts are explicitly scoped. Roles are bundles of canonical permission keys. Unknown keys, scope mismatch and revoked/expired grants fail closed.
- No fake metrics, money, permissions, order states or ETA. Mock data must be isolated and clearly labelled.
- Shared contracts/components/config live in `shared/`; use adapters rather than duplicate auth, data, native, payment, storage, messaging and maps integrations.
- Keep low/mid Android/WebView support, 360–412px layouts, low data, accessible contrast and 44px touch targets. Verify desktop as well.
- Native/web session is unified; one refresh lock and logout propagation. Build-stamped environment only; no hostname inference for native builds. Staging artifacts must never contain production project reference.

## 4. Review, merge and release
- A Codex integrator or Claude 10 may merge into `web-portal` only after reviewing the complete diff, confirming task/contract ownership, checking for security/data risks, verifying the PR description and required checks, and ensuring no unresolved blocking review threads or merge conflicts. Require the repository's mandatory CI checks; do not bypass protections or use admin overrides.
- If review is not clean, request changes and leave the PR open. Record reviewer, merge SHA, tests and limitations in the tracker.
- A task is DONE only after tests and evidence, CI, mobile/desktop checks where relevant, real staging behavior verified, tracker updated with commit and limitations. For backend: migration replay, SQL/RLS regression, staging result and DB_CONTRACT update. For frontend: true loading/empty/error/success states, API contracts, accessibility/responsive evidence.
- Production remains separate: PR `web-portal → main`, reviewed CI and explicit owner approval for release, production migrations or deployment. No direct deploy claims unless verified.

## 5. Handoffs
Use concise docs: **Summary; owner/lane; files; contract/version (inputs/outputs, permissions/scopes, states/errors); mock vs live; tests/evidence; gaps/risks; requested next action.** Update tracker and the contract, not a separate long-lived narrative report.
Claude 10 moderates cross-agent conflicts; Codex 1/2 coordinate full-stack work and integration. All route product/security decisions that exceed accepted contracts to the owner.
