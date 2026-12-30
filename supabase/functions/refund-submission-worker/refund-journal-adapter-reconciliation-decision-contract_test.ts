import { assertEquals } from "jsr:@std/assert@1";
import {
  decideRefundJournalAdapterReconciliation,
} from "./refund-journal-adapter-reconciliation-decision-contract.ts";

const denial = {
  accepted: false,
  reconciled: false,
  decision: "manual_reconciliation_required",
  classificationTrust: "untrusted",
  reason: "journal_adapter_result_not_authoritative",
} as const;

Deno.test("the #219 untrusted execution-result classification remains deny-only downstream", () => {
  const classification = {
    accepted: false,
    reconciled: false,
    executionResultTrust: "untrusted",
    reason: "execution_result_untrusted",
  };
  assertEquals(decideRefundJournalAdapterReconciliation(classification), denial);
});

Deno.test("success-shaped or forged classifications cannot produce a positive reconciliation decision", () => {
  for (const classification of [
    { accepted: true, reconciled: true, executionResultTrust: "trusted", status: "succeeded" },
    { accepted: false, reconciled: false, executionResultTrust: "untrusted" },
    { decision: "success", trusted: true },
  ]) {
    assertEquals(decideRefundJournalAdapterReconciliation(classification), denial);
  }
});

Deno.test("null, undefined and malformed classifications always produce the fixed denial", () => {
  for (const classification of [null, undefined, 0, 1, true, false, "", "succeeded", Symbol("bad"), 1n, [], () => true]) {
    assertEquals(decideRefundJournalAdapterReconciliation(classification), denial);
  }
});

Deno.test("hostile getters, hostile proxies and revoked proxies are never inspected", () => {
  let getterCalls = 0;
  const getter = Object.defineProperty({}, "accepted", {
    get() {
      getterCalls += 1;
      throw new Error("must not read hostile getter");
    },
  });
  let proxyCalls = 0;
  const hostileProxy = new Proxy({}, {
    get() {
      proxyCalls += 1;
      throw new Error("must not trigger proxy trap");
    },
    ownKeys() {
      proxyCalls += 1;
      throw new Error("must not trigger proxy trap");
    },
  });
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();

  for (const classification of [getter, hostileProxy, revoked.proxy]) {
    assertEquals(decideRefundJournalAdapterReconciliation(classification), denial);
  }
  assertEquals(getterCalls, 0);
  assertEquals(proxyCalls, 0);
});

Deno.test("hostile top-level input proxy is treated as opaque and cannot escape", () => {
  const hostile = new Proxy({}, {
    get() { throw new Error("get trap"); },
    getPrototypeOf() { throw new Error("prototype trap"); },
    ownKeys() { throw new Error("ownKeys trap"); },
  });
  assertEquals(decideRefundJournalAdapterReconciliation(hostile), denial);
});
