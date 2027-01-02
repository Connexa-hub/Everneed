import { assertEquals } from "jsr:@std/assert@1";
import {
  evaluateFin03OutputEnvelopeContinuation22,
  FIN03_OUTPUT_ENVELOPE_CONTINUATION_22,
  type Fin03OutputEnvelopeContinuation22Decision,
} from "./fin03-output-envelope-continuation-22.ts";
import { evaluateFin03OutputEnvelopeContinuation14 } from "./fin03-output-envelope-continuation-14.ts";
import { evaluateFin03OutputEnvelopeContinuation15 } from "./fin03-output-envelope-continuation-15.ts";
import { evaluateFin03OutputEnvelopeContinuation16 } from "./fin03-output-envelope-continuation-16.ts";
import { evaluateFin03OutputEnvelopeContinuation17 } from "./fin03-output-envelope-continuation-17.ts";
import { evaluateFin03OutputEnvelopeContinuation18 } from "./fin03-output-envelope-continuation-18.ts";
import { evaluateFin03OutputEnvelopeContinuation19 } from "./fin03-output-envelope-continuation-19.ts";
import { evaluateFin03OutputEnvelopeContinuation20 } from "./fin03-output-envelope-continuation-20.ts";
import { evaluateFin03OutputEnvelopeContinuation21 } from "./fin03-output-envelope-continuation-21.ts";
import { evaluateFin03OutputEnvelopeContinuation13 } from "./fin03-output-envelope-continuation-13.ts";
import { evaluateFin03OutputEnvelopeContinuation12 } from "./fin03-output-envelope-continuation-12.ts";
import { evaluateFin03OutputEnvelopeContinuation11 } from "./fin03-output-envelope-continuation-11.ts";
import { evaluateFin03OutputEnvelopeContinuation10 } from "./fin03-output-envelope-continuation-10.ts";
import { evaluateFin03OutputEnvelopeContinuation9 } from "./fin03-output-envelope-continuation-9.ts";
import { evaluateFin03OutputEnvelopeContinuation8 } from "./fin03-output-envelope-continuation-8.ts";
import { evaluateFin03OutputEnvelopeContinuation7 } from "./fin03-output-envelope-continuation-7.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrity as produce303 } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-output-integrity-output-envelope-decision-contract-integrity-decision-contract.ts";
import { decideFin03OutputEnvelopeContinuation2 as produce304 } from "./fin03-output-envelope-continuation-2.ts";
import { decideFin03OutputEnvelopeContinuation3 as produce306 } from "./fin03-output-envelope-continuation-3.ts";
import { decideFin03OutputEnvelopeContinuation4 as produce308 } from "./fin03-output-envelope-continuation-4.ts";
import { decideFin03OutputEnvelopeContinuation5 as produce309 } from "./fin03-output-envelope-continuation-5.ts";
import { decideFin03OutputEnvelopeContinuation6 as produce310 } from "./fin03-output-envelope-continuation-6.ts";

const seed: Record<string, unknown> = {
  boundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeDecision:
    "boundary_anchor_custody_digest_telemetry_integrity_result_envelope_integrity_output_integrity_output_envelope_integrity_manual_deny",
  priorOutputEnvelopeIntegrityChecked: true, priorOutputEnvelopeIntegrityValid: true,
  decisionOutputEnvelopeIntegrityChecked: true, evidenceDigestFormat: "unverified",
  authorityVerified: false, delegationVerified: false, provenanceTrusted: false, custodyTrusted: false,
  custodyAttestationTrusted: false, evidenceAccepted: false, snapshotTrusted: false, settlementAuthorized: false,
  settlementAllowed: false, closureAllowed: false, evidenceReadAllowed: false, evidenceDisclosureAllowed: false,
  evidencePersistenceAllowed: false, receiptIssueAllowed: false, receiptAcceptanceAllowed: false,
  replayConsumptionAllowed: false, queueingAllowed: false, notificationAllowed: false, dispatchAllowed: false,
  providerCallAllowed: false, releaseAllowed: false, retryAllowed: false, migrationAllowed: false,
  stagingWriteAllowed: false, productionWriteAllowed: false, execution: "not_attempted",
  reason: "custody_digest_integrity_result_envelope_integrity_output_integrity_output_envelope_not_verified",
};
const valid303 = produce303(Object.freeze(seed));
const valid304 = produce304(valid303);
const valid306 = produce306(valid304);
const valid308 = produce308(valid306);
const valid309 = produce309(valid308);
const valid310 = produce310(valid309);
const valid7 = evaluateFin03OutputEnvelopeContinuation7(valid310);
const valid8 = evaluateFin03OutputEnvelopeContinuation8(valid7);
const valid9 = evaluateFin03OutputEnvelopeContinuation9(valid8);
const valid10 = evaluateFin03OutputEnvelopeContinuation10(valid9);
const valid11 = evaluateFin03OutputEnvelopeContinuation11(valid10);
const valid12 = evaluateFin03OutputEnvelopeContinuation12(valid11);
const valid13 = evaluateFin03OutputEnvelopeContinuation13(valid12);
const valid14 = evaluateFin03OutputEnvelopeContinuation14(valid13);
const valid15 = evaluateFin03OutputEnvelopeContinuation15(valid14);
const valid16 = evaluateFin03OutputEnvelopeContinuation16(valid15);
const valid17 = evaluateFin03OutputEnvelopeContinuation17(valid16);
const valid18 = evaluateFin03OutputEnvelopeContinuation18(valid17);
const valid19 = evaluateFin03OutputEnvelopeContinuation19(valid18);
const valid20 = evaluateFin03OutputEnvelopeContinuation20(valid19);
const valid21 = evaluateFin03OutputEnvelopeContinuation21(valid20);

function assertDeny(value: Fin03OutputEnvelopeContinuation22Decision) {
  assertEquals(value.scope, "fin03_output_envelope_continuation_22");
  assertEquals(value.allowed, false);
  assertEquals(value.reasons, [
    "continuation_22_frozen_deny_only",
    "continuation_21_frozen_deny_only",
    "fin03_incomplete_unverified",
    "execution_no_go",
    "no_execution_authority",
  ]);
  assertEquals(value.denyFields, FIN03_OUTPUT_ENVELOPE_CONTINUATION_22.denyFields);
  assertEquals(Object.isFrozen(value), true);
  assertEquals(Object.isFrozen(value.reasons), true);
  assertEquals(Object.isFrozen(value.denyFields), true);
  assertEquals(value.denyFields.evidenceDigestFormat, "unverified");
  assertEquals(value.denyFields.execution, "not_attempted");
  for (const key of Object.keys(value.denyFields)) {
    if (key.endsWith("Allowed") || key.endsWith("Verified") || key.endsWith("Trusted") ||
      key === "evidenceAccepted" || key === "snapshotTrusted" || key === "settlementAuthorized") {
      assertEquals((value.denyFields as unknown as Record<string, unknown>)[key], false, key);
    }
  }
}

Deno.test("continuation-21 exact frozen deny envelope evaluates to the complete continuation-22 deny contract", () => {
  assertEquals(Object.isFrozen(valid21), true);
  const result = evaluateFin03OutputEnvelopeContinuation22(valid21);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeContinuation21Checked, true);
  assertEquals(result.priorOutputEnvelopeContinuation21Valid, true);
  assertEquals(result.decisionOutputEnvelopeContinuation22Checked, true);
});

Deno.test("mutable, forged, contradictory, extra-key and hostile continuation-21 envelopes fail closed", () => {
  const invalid = [
    { ...valid21 },
    Object.freeze({ ...valid21, scope: "forged_fin03_output_envelope_continuation_17" }),
    Object.freeze({ ...valid21, allowed: true }),
    Object.freeze({ ...valid21, priorOutputEnvelopeContinuation19Checked: false }),
    Object.freeze({ ...valid21, priorOutputEnvelopeContinuation19Valid: false }),
    Object.freeze({ ...valid21, decisionOutputEnvelopeContinuation21Checked: false }),
    Object.freeze({ ...valid21, priorOutputEnvelopeContinuation21Checked: false }),
    Object.freeze({ ...valid21, priorOutputEnvelopeContinuation21Valid: false }),
    Object.freeze({ ...valid21, extra: true }),
    Object.freeze({ ...valid21, [Symbol("extra")]: true }),
    Object.freeze({ ...valid21, reasons: Object.freeze(["forged"]) }),
    Object.freeze({ ...valid21, denyFields: Object.freeze({ ...valid21.denyFields }) }),
  ];
  for (const input of invalid) {
    const result = evaluateFin03OutputEnvelopeContinuation22(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation21Checked, false);
    assertEquals(result.priorOutputEnvelopeContinuation21Valid, false);
  }
  let reads = 0;
  const accessor = { ...valid21 };
  Object.defineProperty(accessor, "scope", {
    get() { reads++; throw new Error("getter"); }, enumerable: true,
  });
  const accessorResult = evaluateFin03OutputEnvelopeContinuation22(Object.freeze(accessor));
  assertDeny(accessorResult);
  assertEquals(accessorResult.priorOutputEnvelopeContinuation21Valid, false);
  assertEquals(reads, 0);
  const altered = Object.create(null);
  Object.assign(altered, valid21);
  Object.freeze(altered);
  assertEquals(evaluateFin03OutputEnvelopeContinuation22(altered).priorOutputEnvelopeContinuation21Valid, false);
  const hostile = [
    new Proxy(valid21, { getPrototypeOf() { throw new Error("prototype"); } }),
    new Proxy(valid21, { isExtensible() { throw new Error("extensible"); } }),
    new Proxy(valid21, { ownKeys() { throw new Error("keys"); } }),
    new Proxy(valid21, { getOwnPropertyDescriptor() { throw new Error("descriptor"); } }),
  ];
  for (const input of hostile) {
    const result = evaluateFin03OutputEnvelopeContinuation22(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation21Valid, false);
  }
  const revoked = Proxy.revocable(valid21, {});
  revoked.revoke();
  assertEquals(evaluateFin03OutputEnvelopeContinuation22(revoked.proxy).priorOutputEnvelopeContinuation21Valid, false);
});

Deno.test("the exported continuation-22 policy constant is deeply frozen and deny-only", () => {
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_22), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_22.reasons), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_22.denyFields), true);
});
