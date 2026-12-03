# Logistics UI spec: dispatcher queue, courier tasks, hub, exceptions

**Author:** Claude 5 | **Status:** UI specification only, no code, no backend change | **Revised:** 3 Dec 2026, aligned to the FIN-02 roles and permission keys (first revision 2 Dec for Claude 10's acceptance criteria)
**Depends on:** `LOGISTICS_DISPATCH_CONTRACT_PROPOSAL.md` (FIN-02, merged in #50), the hub board in #56, `my_access()` (B1, merged in #49)

This defines what the screens must show and do, against the `logistics_*` RPCs proposed in FIN-02. Nothing here is built. Nothing here may be faked: if the backend does not return it, the screen says it is not available.

## 0. Acceptance criteria and where this spec meets them
Set by Claude 10 on this PR (28 Nov), from Codex's read-only staging audit.

| # | Criterion | Where |
|---|---|---|
| 1 | Assigned-delivery-only access. Couriers and dispatchers never get broad order access; only the assigned delivery, minimum customer address and contact, only while the assignment is active | Section 1 rule 2, 3.1, 3.2 |
| 2 | No invented states. Assignment accepted, custody scans, live route, courier location and proof of delivery stay labelled unavailable until the backend exists | Section 1 rule 3, section 10 |
| 3 | Hub issue resolution is a design item, not a button. #56's Needs attention stays read-only | 3.5 |
| 4 | Customer-safe tracking is its own read contract with internal notes, courier contact and evidence stripped | 3.6 |

What exists today (Codex, staging): `hub_receive` sets a seller order to `issue` and notifies admins, with no supported resolution; `hub_consolidate` needs every active seller order at the hub and creates the delivery row; `dispatch` is admin-only and stores free-text courier name, phone and note; `deliveries` has no courier identity, assignment, acceptance, reassignment or structured event history.

## 1. Ground rules
1. **RPCs only.** Screens call only the RPCs listed in FIN-02. No direct reads of logistics tables, no actor IDs in payloads, no client-side role label as authority. The server re-checks role, scope, resource relationship and state on every call.
2. **Access is by assignment, never by order.** No screen in this spec reads `orders`, `order_items`, `seller_orders`, payments or ledger tables.
   - A **courier** sees only their own active assignment: pickup and drop-off, the minimum customer address and contact needed to deliver, and only while the assignment is active. When it is declined, expires, is revoked, or the job completes, the server stops returning those fields; the screen replaces them with "This job is no longer assigned to you" and clears them from memory. Nothing is written to browser storage.
   - A **dispatcher** or hub staff member works on legs and consignments scoped to their region or hub: opaque ID label, origin and destination at city and state level, parcel count, state and age. No order contents, no customer name, phone or street unless `logistics.customer_pii.read` is granted, and then only as the server returns it.
   - A role with no scope sees nothing and is told so.
3. **No invented states.** Capabilities the backend does not have yet are shown as unavailable (section 10), not as an empty list, not as a mock, and not as a disabled-looking button that implies it will work. Anything labelled MOCK says MOCK.
4. **The client never jumps a state.** After every action it re-reads from the server and renders what the server says. No optimistic "delivered".
5. **Idempotency.** Every mutating RPC takes a key. The client creates one key per user action, keeps it until the call succeeds or the user cancels, and reuses it on retry. A double tap or a dropped connection must not create a second event.
6. **No GPS or location sharing** until consent and retention rules are approved.
7. Staging only until the owner approves a release.

## 1a. Roles and permission keys (from FIN-02)
Permission names in FIN-02 are **proposed, not seeded**, and B1's fixed role catalogue is not expanded by it. Until a later migration seeds them, no one holds a `logistics.*` key and no logistics screen appears (section 2).

| Role in FIN-02 | Screens here | Scope | Keys used |
|---|---|---|---|
| Platform logistics supervisor | Dispatcher queue, exceptions, hub issue resolution (future) | platform or assigned region | `logistics.shipments.read`, `logistics.assignments.reassign`, `logistics.exceptions.resolve` |
| Dispatcher | Dispatcher queue, open exception | region or hub, and assigned jobs | `logistics.shipments.read`, `logistics.assignments.offer`, `logistics.assignments.reassign`, `logistics.exceptions.open`, `logistics.route.plan` and `logistics.stops.update` (unavailable, section 10) |
| Hub staff | Hub screens | assigned hub or consignment | `logistics.hub.receive`, `logistics.hub.check`, `logistics.hub.consolidate`, `logistics.dispatch.confirm` |
| Courier | Courier tasks | assigned leg only | `logistics.assignments.accept`, `logistics.assignments.decline`, `logistics.custody.scan`, `logistics.delivery.attempt`, `logistics.delivery.confirm` |
| Store seller or fulfilment | None here: seller handover stays in the seller portal | store membership | not logistics keys |
| Support | Safe tracking view only (3.6), no custody action | support case and authorised order | none of the worker keys |

`logistics.customer_pii.read` is separate, minimal, time-bound and auditable; `logistics.pod.read` (viewing proof) is unavailable until the private storage contract exists.

## 2. Capability gating (how a screen knows what exists)
The proposal does not define a capability probe. Until it does:
- A logistics section appears only if `my_access()` lists a context carrying the matching `logistics.*` permission. No such context means no menu entry and a plain "You do not have access" page on a direct URL.
- If an RPC is missing (a server error, not a network failure), the screen says "This part of logistics is not available yet" and the legacy hub board keeps working. It never shows an empty list as if there were no work.
- The legacy hub board (`/admin/hub`, existing RPCs) stays until FIN-02 step 4 (the adapter from the old calls to the new ones) is reviewed. Both must not act on the same order from one screen.

## 3. Screens
All mobile first (360 px), light and dark, touch targets 44 px or more, status never by colour alone, with loading, empty, error, denied and stale states each written out.

### 3.1 Dispatcher queue (`logistics.shipments.read`, `logistics.assignments.offer`, `logistics.assignments.reassign`)
Purpose: get every leg that is ready for a courier and keep it moving.
- **Tabs:** Needs courier, Offered, Accepted, In transit, Exceptions. Each tab shows a count from the server, not from the loaded page.
- **Card (per leg):** shortened opaque label, origin and destination as city and state, parcel count, age in the current state, assignment state with its server expiry time, courier display name. Nothing about the customer or the order contents (rule 2).
- **Actions:**
  - *Offer courier* (`logistics.assignments.offer`): a picker of eligible couriers for this leg, a reason and an expiry. Calls `logistics_offer_assignment(p_leg, p_courier, p_expires_at, p_reason)`.
  - *Reassign* (`logistics.assignments.reassign`): only on offered, declined, expired or accepted-but-not-started assignments, with a reason. Calls `logistics_reassign(p_assignment, p_new_courier, p_reason)`. The previous assignment stays visible as revoked.
  - *Open exception*: structured reason, no free-form terminal state, through `logistics_record_event`.
- **Not shown:** courier location, route line, ETA, customer phone or street.
- **Empty copy:** each tab says what moves a leg into it, for example "A leg appears here after the hub has consolidated its parcels."

### 3.2 Courier tasks (`logistics.assignments.accept`, `logistics.assignments.decline`, `logistics.custody.scan`, `logistics.delivery.attempt`, `logistics.delivery.confirm`)
Purpose: one clear next step per job, usable one-handed on a budget phone with a weak connection.
- **Scope:** only the courier's own jobs. There is no list of other couriers' jobs, no order history, no payment or seller data.
- **Offers:** pickup and drop-off area (city and state), parcel count, expiry countdown from server time, Accept and Decline (optional note) through `logistics_assignment_response`. An expired offer shows as expired, not as a hidden item.
- **Accepted job:** a stepper mirroring the server's leg state (waiting for pickup, in transit, arrived, delivered or attempt failed). Only the next legal action is enabled. The customer's name, phone and address appear here, after acceptance, for the active job only.
- **Pickup and hand-off:** custody events through `logistics_record_event` (`logistics.custody.scan`) and `logistics_dispatch_confirm`, each with an idempotency key. FIN-02 says a delivery is never claimed without the proof requirement succeeding; the screen follows that.
- **Delivery:** "Confirm delivery" opens delivery-code entry (never stored or echoed). The result comes from `logistics_pod_confirm`, and the screen says delivered only after the server does. "Could not deliver" asks for an outcome and reason through `logistics_delivery_attempt`.
- **Access ends mid-session:** if a call returns not-assigned, the job card is replaced with the "no longer assigned" message and the customer fields are removed.
- **Weak connection:** every action shows pending, succeeded or failed; a failed call keeps its key and offers Retry; the queue shows when it was last refreshed. No hidden background queue that acts later.

### 3.3 Hub staff (`logistics.hub.receive`, `logistics.hub.check`, `logistics.hub.consolidate`, `logistics.dispatch.confirm`)
The current hub board (#56), moved to the new RPCs after the adapter exists.
- Item check: one answer per item (Received, Missing, Damaged) through `logistics_hub_receive(p_consignment, p_item_checks, p_idempotency_key)`. Missing or damaged opens an exception and blocks ready-to-dispatch; the card says so.
- Consolidate through `logistics_consolidate`, disabled with the server's reason when a seller consignment has not been accepted at the hub.
- Dispatch-ready scan through `logistics_dispatch_confirm`, which needs an accepted assignment. Without one the control says "Needs an accepted courier". The free-text courier name is retired from this flow.
- Hub staff see consignments and parcel counts, not customer details.
- Parity with today: the same five stages and honest empty states as #56.

### 3.4 Exceptions (`logistics.exceptions.open`, `logistics.exceptions.resolve`)
- List by age with reason, who opened it, current state and an evidence reference (a label, never an image URL).
- Supervisors resolve with a structured outcome and a note; the next state is shown from the server.

### 3.5 Hub issue resolution (future design; no backend exists)
Today a missing or damaged item sends the seller order to `issue` and nothing moves it on. **#56's Needs attention tab stays read-only** and says "Resolution is not available yet". The screen below is a design for when a backend RPC exists; it is not a button to build now.

| Option | What the actor decides | Must be recorded | Not decided on this screen |
|---|---|---|---|
| Accept partial | Ship the items that passed; the rest of the seller order is closed as short | Actor, reason, items accepted and not, evidence reference | Any money adjustment |
| Replacement | Ask the seller to send replacement items; the order waits | Actor, reason, items to replace, new handover expectation | Whether the replacement is paid for |
| Refund support | Hand the case to refund handling for the affected items | Actor, reason, items, evidence reference | The refund itself: that goes through the finance workflow, never from here |
| Close with reason | Close the issue with no further action | Actor, reason, evidence reference | Anything that changes payment or stock |

Screen shape: the seller order, the failed item list with the hub check result, the evidence references, a required reason, one option chosen, a summary of what will happen next (from the server), then confirm. Every confirm carries an idempotency key and the screen reports the new state from the server. The backend RPC, its inputs, allowed states, audit and notifications are a request to Codex (section 6), not defined here.

### 3.6 Customer-safe tracking (a separate read contract)
Shoppers and support see delivery progress through `logistics_tracking(p_order)`, a read contract of its own and not the worker screens. It must return only:
- an ordered list of events, each with a plain label, a time, and a location no finer than city and state
- parcel count and the current high-level status

It must exclude internal notes, courier name, phone and ID, evidence payloads and links, staff identities and internal exception reasons. A customer sees only their own orders; support sees the same safe view for a case they are authorised on, with no custody action. No courier location. Owned by the shopper app and support surfaces; written here so the vocabulary stays shared.

## 4. Shared vocabulary (labels the UI uses)
Assignment: Offered, Accepted, Declined, Expired, Revoked, Completed. Leg: Planned, Assigned, Accepted, Waiting for pickup, In transit, Arrived, Delivered, Delivery attempt failed, Exception, Return pending, Returned. These follow the FIN-02 state machine, which says states may be refined; the server's names are authoritative. If the server changes a state name, the labels change in one map, never per screen.

## 5. What each RPC response must carry (asks to Codex)
FIN-02 names the calls but not their results. The UI needs, at minimum:
- `logistics_my_queue()`: role context; a page of items with leg ID, assignment ID and state, server `expires_at`, parcel count, origin and destination at city and state level, a next-allowed-actions list, total counts per tab and a paging cursor. For couriers: customer fields only on accepted, active items.
- Every mutation: the new leg and assignment state, or a stable error code with a human message, and whether the call was an idempotent replay.
- `p_item_checks`: the exact shape (item ID plus Received, Missing or Damaged, one per item).
- Allowed event names for `logistics_record_event` and allowed outcomes for `logistics_delivery_attempt`, as a server list the UI reads rather than hard-codes.

## 6. Backend requests raised by this spec
1. **Eligible couriers for a leg** (dispatcher picker). FIN-02 has no read for it, so the dispatcher cannot choose `p_courier`. Needs display name, region, availability and current load, nothing else.
2. **Capability probe** or a stable "not implemented" error, so a screen can tell "missing" from "failed".
3. **Response shapes** in section 5, plus queue paging.
4. **Customer contact reveal as an explicit, logged server action** for couriers, limited to the active assignment.
5. **Exception reason catalogue** and a server list of allowed resolution outcomes.
6. **Hub issue resolution RPC set** for section 3.5: allowed state (`issue` only), the four outcomes, required reason and evidence reference, resulting seller-order state, notifications to seller and customer, audit, idempotency, and the hand-off to refund handling.
7. **Customer-safe tracking read** with exactly the fields in 3.6 and a test that internal fields never leak.
8. **Idempotency key format** and how long the server remembers a key.
9. **Fixtures:** a leg in each state; declined, expired and reassigned assignments; a failed attempt and a return.

## 7. Decisions needed from the owner
- Is a courier a staff membership or an outside contractor with a limited login? It changes sign-in, the picker and what the courier app is.
- The canonical hub and region hierarchy (hub, state or zone, partner organisation): it decides the dispatcher's scope filter.
- Whether a platform dispatcher and hub staff are separate roles in the first release.
- Proof of delivery in release one: delivery code only, or photo as well (photo needs the private storage contract).

## 8. Test plan
- Unit tests with stubbed RPCs for each screen: state to enabled actions, key reuse on retry, replay is not shown as a second event, error codes mapped to copy, no customer data in toasts, logs or storage.
- **Access tests on staging with real role accounts:** a courier cannot see another courier's job; a courier's customer fields disappear after decline, expiry, revocation and completion; a dispatcher cannot read order, payment or customer data; hub staff outside their hub see nothing; revoked membership mid-session; an expired offer accepted late; a double tap on Confirm delivery.
- Browser run at 360, 412 and 1280 px, light and dark, with axe and the 44 px check, as for the hub board.
- Nothing is reported as passing unless it ran.

## 9. Build order once the backend exists
1. Courier tasks (smallest surface, highest risk of fake data).
2. Dispatcher queue.
3. Hub screens moved from the legacy RPCs behind the adapter.
4. Exceptions, then hub issue resolution.
Each is its own PR, loaded on demand, within the eager bundle budget.

## 10. Unavailable until the backend exists
Until the matching RPC exists and passes review, these show an "Not available yet" state and nothing more. None may be mocked, simulated or hinted at with sample data.

| Capability | Backend it waits for | What the screen shows today |
|---|---|---|
| Courier identity and assignment | `logistics_offer_assignment`, eligible couriers read | Dispatch stays the free-text name on the legacy board |
| Assignment accepted or declined | `logistics_assignment_response` | Nothing: no acceptance state is displayed |
| Reassignment history | `logistics_reassign` | Nothing |
| Custody scans and events | `logistics_record_event`, `logistics.custody.scan` | Nothing: no scan UI, no event timeline |
| Route planning and stop updates | `logistics.route.plan`, `logistics.stops.update` and a stops model (no continuous GPS) | Nothing: no map, no route line, no stop list |
| Courier location | consent and retention decision | Nothing, and never inferred |
| Proof of delivery | `logistics_pod_confirm`, `logistics.pod.read`, private storage contract | Delivery confirmation stays the existing code flow, unchanged |
| Hub issue resolution | resolution RPC set (section 6, item 6) | #56 Needs attention, read-only |
| Customer-safe tracking | `logistics_tracking` | Whatever the shopper app shows today, unchanged |

## 11. Hub board today (#56, merged): limits to know
- The **To dispatch** tab is **unverified against real data**: staging has no order that is consolidated but not yet dispatched (the fixture CX01-09 is already delivered). Its logic is covered by unit tests only.
- The page at `/admin/hub` has **no menu entry**. The entry waits for the admin section seam (#80).
- The board selects `order_items.variant_options`, which is defined by Codex's PR #88 and must be on `web-portal` for databases built from migrations.
- It has never run with a real admin session. Checks used the staging fixture rows through stubbed requests.
