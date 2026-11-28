# Logistics UI spec: dispatcher queue, courier tasks, hub and exceptions

**Author:** Claude 5 | **Status:** UI specification only, no code, no backend change | **Base:** `web-portal` `5840ed3`
**Depends on:** `LOGISTICS_DISPATCH_CONTRACT_PROPOSAL.md` (FIN-02, PR #50), the hub board in PR #56, `my_access()` (CX-02, PR #49)

This defines what the screens must show and do, against the `logistics_*` RPCs proposed in FIN-02. Nothing here is built. Nothing here may be faked: if the backend does not return it, the screen says it is not available.

## 1. Ground rules (from the FIN-02 frontend contract)
1. Screens call only the RPCs listed in FIN-02. No direct reads of logistics tables, no payload actor IDs, no client-side role labels as authority. The server re-checks role, scope, resource relationship and state on every call.
2. No fake assignment acceptance, custody scan, live route, courier location or proof of delivery. No GPS until consent and retention are approved.
3. The client never jumps a state. After every action it re-reads from the server and renders what the server says. No optimistic "delivered".
4. Every mutating RPC takes an idempotency key. The client creates one key per user action, keeps it until the call succeeds or the user cancels, and reuses it on retry. A double tap or a dropped connection must not create a second event.
5. Customer name, phone and address are shown to a courier only after that courier has accepted the assignment, only for the active job, and are not cached in browser storage. Dispatchers and hub staff see city and state only unless `logistics.customer_pii.read` is granted.
6. Staging only until the owner approves a release.

## 2. Capability gating (how a screen knows what exists)
The proposal does not define a capability probe. Until it does:
- A logistics section appears only if `my_access()` (CX-02) lists a context carrying the matching `logistics.*` permission. No such context means no menu entry and a plain "You do not have access" page on direct URL.
- If an RPC is missing (error from the server, not a network failure), the screen shows "This part of logistics is not available yet" and keeps the legacy hub board working. It never shows an empty list as if there were no work.
- The legacy hub board (`/admin/hub`, existing RPCs) stays until FIN-02 step 4 (migration adapter) is reviewed. Both must not act on the same order from one screen.

## 3. Screens
All screens are mobile first (360 px), light and dark, touch targets 44 px or more, status never by colour alone, loading, empty, error, denied and stale states each written out.

### 3.1 Dispatcher queue (`logistics.shipments.read`, `logistics.assignments.offer`)
Purpose: get every leg that is ready to carry a courier, and keep it moving.
- **Tabs:** Needs courier · Offered · Accepted · In transit · Exceptions. Each tab shows a count from the server, not from the loaded page.
- **Card (per leg):** shipment label (the opaque ID shortened the same way as parcel labels today), origin and destination as city/state, number of parcels, age in the current state, assignment state with its server expiry time, assigned courier display name.
- **Actions:**
  - *Offer courier*: opens a picker of eligible couriers for this leg, a reason, an expiry. Calls `logistics_offer_assignment(p_leg, p_courier, p_expires_at, p_reason)`.
  - *Reassign*: only on offered, declined, expired or accepted-but-not-started assignments. Requires a reason. Calls `logistics_reassign(p_assignment, p_new_courier, p_reason)`. History stays visible (the previous assignment is shown as revoked, never rewritten).
  - *Open exception*: structured reason, no free-form terminal state. Calls `logistics_record_event(p_leg, 'exception', …)`.
- **Not shown:** courier location, route polyline, ETA, customer phone or street.
- **Empty copy:** each tab says what moves a leg into it, for example "A leg appears here after the hub has consolidated its parcels."

### 3.2 Courier tasks (`logistics.assignments.accept`, `logistics.delivery.attempt`, `logistics.delivery.confirm`)
Purpose: one clear next step per job, usable one-handed on a budget phone and a weak connection.
- **Offers:** pickup area and drop-off area (city/state), parcel count, expiry countdown from the server time. Two buttons: Accept, Decline (optional note). Calls `logistics_assignment_response`. An expired offer shows as expired, not as a hidden item.
- **Accepted job:** a stepper that mirrors the server leg state (pickup pending → in transit → arrived → delivered or attempt failed). Only the next legal action is enabled. Customer name, phone and address appear here, and only here, after acceptance.
- **Pickup / hand-off:** scan or confirm the parcel through `logistics_record_event` / `logistics_dispatch_confirm` with the idempotency key.
- **Delivery:** "Confirm delivery" opens the delivery-code entry (never stored or echoed). Result comes from `logistics_pod_confirm`; the screen says delivered only after the server does. "Could not deliver" asks for an outcome and reason and calls `logistics_delivery_attempt`.
- **Weak connection:** every action shows pending, succeeded or failed; a failed call keeps its idempotency key and offers Retry. The queue shows when it was last refreshed. No background queue that acts later without the courier seeing it.
- **Never shown:** other couriers' jobs, order history, payment or seller data.

### 3.3 Hub staff (`logistics.hub.receive`, `logistics.hub.check`, `logistics.hub.consolidate`, `logistics.dispatch.confirm`)
The current hub board, moved to the new RPCs after the adapter exists.
- Check items: one answer per item (Received / Missing / Damaged) through `logistics_hub_receive(p_consignment, p_item_checks, p_idempotency_key)`. Missing or damaged opens an exception and blocks ready-to-dispatch; the card says so.
- Consolidate through `logistics_consolidate`, disabled with the server's reason when a seller consignment is not accepted at the hub.
- Dispatch-ready scan through `logistics_dispatch_confirm`, which requires an accepted assignment. If there is none, the button is disabled and says "Needs an accepted courier". Free-text courier name is retired from this flow.
- Parity with today: the same five stages and the same honest empty states as PR #56.

### 3.4 Exceptions (`logistics.exceptions.open`, `logistics.exceptions.resolve`)
- List by age with reason, who opened it, current state and the evidence reference (a label only, never an image URL).
- Supervisors resolve with a structured outcome and a note; the next state is shown from the server. This is where a failed hub check, today stuck in `issue`, gets its resolution once FIN-02 exists.

### 3.5 Tracking timeline (customer and support)
Render `logistics_tracking(p_order)` as an ordered list with plain labels. It already excludes internal notes, worker contact and evidence. Owned by the shopper app and support surfaces; listed here only so the vocabulary below stays shared.

## 4. Shared vocabulary (labels the UI uses)
Assignment: Offered, Accepted, Declined, Expired, Revoked. Leg: Planned, Assigned, Accepted, Waiting for pickup, In transit, Arrived, Delivered, Delivery attempt failed, Exception, Return pending, Returned. These follow the FIN-02 state machine; if the server changes a state name, the labels change in one map, never per screen.

## 5. What each RPC response must carry (asks to Codex)
FIN-02 names the calls but not their results. The UI needs, at minimum:
- `logistics_my_queue()`: role context, a page of items with leg ID, assignment ID and state, server `expires_at`, parcel count, origin and destination at city/state level, a next-allowed-actions list, total counts per tab, a cursor for paging. For couriers: customer fields only on accepted items.
- Every mutation: the new leg and assignment state, or a stable error code plus a human message, and whether the call was an idempotent replay.
- `p_item_checks`: the exact shape (item ID plus Received / Missing / Damaged, one per item).
- Allowed event names for `logistics_record_event` and allowed outcomes for `logistics_delivery_attempt`, as a server list the UI reads rather than hard-codes.

## 6. Backend requests raised by this spec
1. **Eligible couriers for a leg** (dispatcher picker). FIN-02 has no read for it; the dispatcher cannot choose `p_courier` without one. Needs display name, region, availability, current load, nothing else.
2. **Capability probe** or a stable "not implemented" error, so a screen can tell "missing" from "failed".
3. **Response shapes** in section 5, plus pagination for the queue.
4. **Customer PII reveal as an explicit, logged server action** for couriers (the proposal says access is logged; the UI needs the call that does it).
5. **Exception reason catalogue** and a server list of allowed resolution outcomes.
6. **Idempotency key format** and how long the server remembers a key.
7. **Fixtures:** a leg in each state, a declined, an expired and a reassigned assignment, a failed attempt and a return, so the screens can be tested against real rows.

## 7. Decisions needed from the owner
- Is a courier a staff membership or an outside contractor with a limited login? It changes sign-in, the picker and what the courier app is.
- Canonical hub/region hierarchy (hub, state or zone, partner organisation): it decides the dispatcher's scope filter.
- Whether a platform dispatcher and hub staff are separate roles in the first release.
- Proof-of-delivery in release one: delivery code only, or photo as well (photo needs the private storage contract).

## 8. Test plan
- Unit tests with stubbed RPCs for each screen: state to enabled actions, idempotency key reuse on retry, replay is not shown as a second event, error codes mapped to copy, no PII in toasts or storage.
- Browser run at 360, 412 and 1280 px, light and dark, with axe and the 44 px check, as for the hub board.
- Staging with the fixtures above and real role accounts: scope escape attempts (another courier's leg, another hub), revoked membership mid-session, expired offer accepted late, double tap on Confirm delivery.
- Nothing is reported as passing unless it ran.

## 9. Build order once the backend exists
1. Courier tasks (smallest surface, highest risk of fake data).
2. Dispatcher queue.
3. Hub screens moved from the legacy RPCs behind the adapter.
4. Exceptions.
Each is its own PR, loaded on demand, within the eager bundle budget.
