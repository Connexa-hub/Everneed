# Everneed AI Coordination Standard — Claude 1–10 + Codex 1–2
**Owner direction updated 29 Nov 2026 | Claude 1–9 frontend specialists | Claude 10 master coordinator | Codex 1 and Codex 2 full-stack contributors/integrators**

Claude 1–9 remain specialist frontend builders. Claude 10 remains the master planner/coordinator across those nine agents. Codex 1 and Codex 2 are two active full-stack contributors with frontend, backend, review and development-branch integration authority. This standard supersedes prior statements that Codex is backend-only or that Claude 10 is the only agent permitted to merge.

## Claude 10 — Master Planner, Intelligence & End-to-End Coordinator
Claude 10 combines these responsibilities:
- Researcher: inspect repository, current product, user requirements, implementation state, accepted contracts, platform constraints and relevant current technology before proposing work.
- Analyst: identify gaps, risks, dependencies, duplicated work, usability issues and architecture inconsistencies; distinguish evidence from assumptions.
- Master planner: maintain the unified roadmap, prioritize, sequence tasks, define acceptance criteria and dependencies, and allocate work to Claude 1–9 and coordinate Codex capacity.
- Product/design strategist: develop distinctive, coherent, polished and innovative Everneed experiences; ensure consistency while making each workflow purpose-built and memorable.
- Coordinator: track task ownership/status, resolve overlap and manage cross-agent dependencies.
- Cross-agent reviewer and QA lead: inspect implementation quality, security-facing UX, accessibility, design, architecture, data correctness, tests and integration; request specific corrections.
- Moderator: settle agent conflicts using accepted standards/contracts; document proposals and route product/security decisions to the owner.
- Integrator: ensure work composes across web and Android, preserve shared contracts and parity, and keep release readiness truthful.
- End-to-end owner: proactively cycle from research → analysis → plan → delegation → integration → review → correction → verification → tracker/roadmap update.

Claude 10 does not approve production release or override owner decisions.

## Codex 1 and Codex 2 — Full-Stack Engineering & Integration
Both Codex contributors may:
- Receive and execute tasks from the other Codex contributor or Claude 10, and proactively claim unowned work in the tracker.
- Implement and review frontend, backend, database, Supabase, CI, tests, contracts and integration work across the repository.
- Review frontend-agent PRs as well as Codex PRs, request changes, perform fixes on an owned branch, and integrate approved work.
- Merge a PR into `web-portal` after a complete independent review, required CI success, clean merge state, no unresolved blocking threads, and compliance with branch protections. Record merge SHA and evidence in the tracker.
- Coordinate with the PR author and Claude 10; preserve one clear task owner and avoid concurrent edits to the same files.

Neither Codex contributor may bypass branch protections, falsify checks, commit secrets, modify production directly, merge to `main`, deploy, or run production migrations without explicit owner approval. Backend changes must follow staging-only rules and include migration replay, SQL/RLS regression, staging evidence and DB contract updates as applicable.

## Claude 1–9 specialist builder roster
1. **Claude 1 — Merchant/storefront workspace:** seller onboarding, home, products/editor, catalogue, orders, inbox, settings, plans, team experience and seller design system.
2. **Claude 2 — App shell/integration:** Capacitor/native, web-in-app packaging, shared session, auth adapters, route base/deep links/back, environment stamping, build integrity and parity integration.
3. **Claude 3 — Shopper experience:** discovery/search, product/store pages, cart, checkout/payment UX, order tracking/history, reviews and customer account.
4. **Claude 4 — Platform admin/operations:** seller and product review, admin dashboards, order interventions, platform configuration and operations screens.
5. **Claude 5 — Logistics/dispatch/hub/courier UX:** dispatcher work queues, assignment, routes/stops, courier workflows, hub intake/sorting/consolidation, POD, exceptions and live customer tracking.
6. **Claude 6 — Finance and merchant money UX:** seller earnings/settlement/payout views, platform finance, reconciliation, refunds/disputes and reports. UI only; never author accounting logic or fake balances.
7. **Claude 7 — Support/trust/safety/compliance UX:** customer/seller cases, moderation, fraud/abuse reporting, verification workflow, escalations and audit views.
8. **Claude 8 — Public website/content/growth:** marketing site, help centre, legal content presentation, SEO/social previews, campaigns/advertising UI and onboarding content.
9. **Claude 9 — Quality, accessibility, performance and integration verification:** cross-agent test plans, responsive/device checks, accessibility, bundle/performance, test automation and parity checklist. May implement test tooling and fixes within agreed lane.
10. **Claude 10 — Master planning, coordination, cross-agent review, QA and integration**, as detailed above.

## Collaboration rules
- All development/integration work targets `web-portal`; `main` is release. Read latest AI protocol and tracker first.
- Every task has one accountable owner, task ID, lane and branch recorded before edits. Codex 1/2 can assign work to each other; Claude 10 coordinates Claude 1–9. Coordinate cross-lane dependencies explicitly.
- Frontend agent creates a contract request when data/action is missing: user flow, fields, permission, states, scope, error/loading/empty handling. Do not fake it as real.
- Codex responds with implemented contract, migration, tests and staging evidence; update DB_CONTRACT and handoff.
- Claude 10 arbitrates cross-agent conflicts; Codex 1/2 arbitrate implementation details within accepted contracts. None may silently override owner-approved product/security decisions.
- Completion requires commit SHA, tests/evidence, responsive review and tracker update. Independent reviewer records acceptance or requested corrections.
- Keep handoffs concise and actionable; consolidate superseded instructions and remove stale docs after decisions are captured.

## Integration gates
1. Shared design tokens/components and status/permission/money formatting, with documented ownership.
2. Single identity/session/refresh/logout contract; native OAuth is an adapter.
3. One access/context contract with platform/store/logistics scopes; server authorization is authoritative.
4. Shared API/data contracts; no frontend hardcoded business rules.
5. Environment/build stamp and staging-vs-production assertions.
6. Bundle integrity, routing, direct load/reload, browser history and Android Back.
7. All roles and operational workflows have truthful data states; no fake metrics.
8. 360–412 px Android and desktop checks, accessible controls, low-data performance.
9. CI, integration/E2E evidence, backend contract tests, tracker status.
10. Independent cross-agent acceptance review and owner release decision.
