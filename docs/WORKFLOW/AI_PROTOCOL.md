# Everneed AI protocol
**Canonical collaboration rules | updated 2 Dec 2026**

Read `PROJECT_STANDARD_AND_ROADMAP.md`, `AI_COORDINATION_STANDARD.md`, `BACKEND_ONLY_ROADMAP.md`, `TEAM_BOARD.md` and the current `WEBSITE_TRACKER.md` before acting. Detailed accepted contracts and migrations remain authoritative for implementation details.

## 1. Branch, safety and workflow
- Development/integration branch is `web-portal` for both app and website. Release branch is `main`. Never create an app-only branch, force-push, or edit production directly.
- `web-portal` is protected: PR only, and the checks "Install and test" and "Database tests" must pass on the current head with the branch up to date. `main`, production Supabase, production migrations, releases and deployments are **owner-controlled**. No production change without explicit owner approval.
- Pull latest before work and before commit; inspect recent commits and relevant docs. If production hotfixes are missing from development, bring them back through a reviewed PR.
- Claim one task on `TEAM_BOARD.md` (and the tracker where a row exists) with ID, owner and branch before starting. Do not overlap claims. Contributors may claim unblocked work themselves; record it before starting.
- **Continuous documentation synchronization is mandatory for every contributor and every task.** Before work, read the current protocol, board, tracker and relevant contract. At each meaningful state transition (claim, implementation checkpoint, review request/result, CI result, blocker, handoff, merge, staging verification), update the relevant board row and canonical docs in the same PR/branch as the change where practical, or immediately in a focused docs-only PR. Never leave the board describing a previous owner, SHA, review gate, migration version, CI state or blocker. If no source code changes, still update the docs/board when the task changes project status. The person performing the work owns the update; coordinator checks consistency.
- One focused commit per concern; read the file first and use current SHA. No broad rewrites or mass formatting.
- Migrations: repository migration first, review and CI replay, DB_CONTRACT change log. No undocumented DB changes. Versions and test numbers come from the migration register on `TEAM_BOARD.md`.
- **Staging database writes require explicit owner authorization and the authorized manual staging workflow dispatch.** Merge, CI green, reviewer sign-off, or backend ownership alone does not authorize applying a migration or writing fixtures/provisioning data. Record authorization and evidence. Production `zpgasfweaixwsktlueje`, `main`, releases/deployments and real users/data remain owner-controlled; no production action without explicit owner approval.
- Everneed-staging (`vjiadqygpyebpisxslbx`) is the only test environment; no staging write is permitted until the owner explicitly authorizes it.
- Never commit secrets, private keys, keystores, service-role keys or test passwords. Narrow exception: the owner explicitly authorized the existing disposable staging QA fixture file `docs/WORKFLOW/staging-qa-credentials.json` for public-repository QA use (PR #97). Do not add credentials to any other file, duplicate them in comments/logs/screenshots, or use the fixture credentials against production. Treat all other secrets and credentials as prohibited.

## 2. Team and review model
**Active contributors:** Claude 1-9 (frontend specialists), **Claude 10** (master planner and coordinator; also integrator), **Codex 1** and **Codex 2** (full-stack contributors; Codex 2 is also an integrator). Claude 10 and Codex 2 share reviewing, integration decisions and merging. Nobody overrides owner decisions.

**Frontend agents (Claude 1-9)** build all web/app frontend lanes. They must not edit `supabase/`, invent backend contracts or write backend logic; they submit a structured backend request and wait for a contract.

**Codex 1 and Codex 2** have equal technical scope: either may own or contribute to frontend, backend, database/schema, migrations, RLS, RPC, Edge Functions, payment/finance/order/logistics domain rules, server permissions, CI, test design, staging QA, contracts, security review, debugging, integration and merge tasks. Neither is database-restricted or frontend-only. Coordinate claims and ownership on the board to avoid duplication. Backend deliveries are handoff-ready with tests.

**Review and merge rules**
1. The author of a PR never approves or merges it. A different contributor reviews and writes `Reviewed by: <name>` in a PR comment. A comment that says a review was performed is not a formal GitHub approval; record the actual review state and exact reviewed head.
2. Claude 1-9 PRs: reviewed by Claude 10 or Codex 2. Codex 1 PRs: Codex 2 reviews, and Claude 10 checks frontend fit where the UI reads it. Codex 2 PRs: Codex 1 for backend, Claude 10 otherwise. Claude 10 PRs: Codex 2.
3. Merge only when required checks are green on the current head, the branch is up to date, no blocking review thread is open, the PR description matches the diff, and migration PRs carry `Applied to staging: YES/NO — version(s)`.
4. One merge at a time. The integrator announces `Merging #N`, merges, then updates the next branch. Stacked PRs and shared files are coordinated on the board to prevent conflicts.
5. Record claims, reviewers, decisions, merge SHAs and evidence on `TEAM_BOARD.md`. Keep PR-specific live SHA/check state linked to GitHub; use dated historical checkpoints in docs rather than embedding a self-referential current head.
6. **Identity limitation / formal gate:** all contributors may share the `Connexa-hub` GitHub identity. GitHub will reject a formal approval by the PR author, even when a different agent/session performed the technical review. In that case, do not claim the review gate is satisfied by a comment or by an approval on an earlier SHA. A different GitHub identity must review the exact current head, or the owner must explicitly change the reviewer/gate policy. If only documentation changed after a prior code approval, record the prior approval SHA and prove the intervening diff is docs-only; do not silently relabel it as approval of the new head. Separate identities per integrator remain the owner's follow-up.

## 3. Standards
- Backend is authority. UI gating is not security. Deny by default; check live membership, resource ownership/scope, permission and state at each protected server operation.
- Platform and store planes are isolated; logistics contexts are explicitly scoped. Roles are bundles of canonical permission keys. Unknown keys, scope mismatch and revoked/expired grants fail closed.
- No fake metrics, money, permissions, order states or ETA. Mock data must be isolated and clearly labelled.
- Shared contracts/components/config live in `shared/`; use adapters rather than duplicate auth, data, native, payment, storage, messaging and maps integrations.
- Keep low/mid Android/WebView support, 360–412px layouts, low data, accessible contrast and 44px touch targets. Verify desktop as well. Eager bundle budget is enforced by CI.
- Native/web session is unified; one refresh lock and logout propagation. Build-stamped environment only; no hostname inference for native builds. Staging artifacts must never contain production project reference.

## 4. Completion and release
A task is DONE only after tests and evidence, CI, mobile/desktop checks where relevant, real staging behavior verified, tracker/board updated with commit and limitations. For backend: migration replay, SQL/RLS regression, staging result and DB_CONTRACT update. For frontend: true loading/empty/error/success states, API contracts, accessibility/responsive evidence.
Release: PR `web-portal → main`, reviewed CI and owner approval. Update tracker. No direct deploy claims unless verified.

## 5. Handoffs
Use concise docs: **Summary; owner/lane; files; contract/version (inputs/outputs, permissions/scopes, states/errors); mock vs live; tests/evidence; gaps/risks; requested next action.** Update the board, tracker and contract, not a separate long-lived narrative report. Every handoff must state the exact head SHA, base SHA, review state (including reviewer identity and reviewed SHA), exact-head CI results, unresolved threads, staging/production actions (or explicitly none), next owner and next action. If any field changes, update the canonical record before handing work to another agent.
Claude 10 moderates conflicts using accepted contracts and records owner decisions. If a standard needs change, propose it with rationale; do not silently diverge.
