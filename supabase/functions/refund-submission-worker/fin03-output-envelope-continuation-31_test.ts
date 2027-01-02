import { assertEquals } from "jsr:@std/assert@1";
import {
  evaluateFin03OutputEnvelopeContinuation31,
  FIN03_OUTPUT_ENVELOPE_CONTINUATION_31,
  FIN03_OUTPUT_ENVELOPE_CONTINUATION_31_REASONS,
  type Fin03OutputEnvelopeContinuation31Decision,
} from "./fin03-output-envelope-continuation-31.ts";
import { evaluateFin03OutputEnvelopeContinuation22 } from "./fin03-output-envelope-continuation-22.ts";
import { evaluateFin03OutputEnvelopeContinuation23 } from "./fin03-output-envelope-continuation-23.ts";
import { evaluateFin03OutputEnvelopeContinuation24 } from "./fin03-output-envelope-continuation-24.ts";
import { evaluateFin03OutputEnvelopeContinuation25 } from "./fin03-output-envelope-continuation-25.ts";
import { evaluateFin03OutputEnvelopeContinuation26 } from "./fin03-output-envelope-continuation-26.ts";
import { evaluateFin03OutputEnvelopeContinuation27 } from "./fin03-output-envelope-continuation-27.ts";
import { evaluateFin03OutputEnvelopeContinuation28, FIN03_OUTPUT_ENVELOPE_CONTINUATION_28 } from "./fin03-output-envelope-continuation-28.ts";
import { evaluateFin03OutputEnvelopeContinuation29 } from "./fin03-output-envelope-continuation-29.ts";
import { evaluateFin03OutputEnvelopeContinuation30, FIN03_OUTPUT_ENVELOPE_CONTINUATION_30 } from "./fin03-output-envelope-continuation-30.ts";
import { evaluateFin03OutputEnvelopeContinuation21 } from "./fin03-output-envelope-continuation-21.ts";
import { evaluateFin03OutputEnvelopeContinuation20 } from "./fin03-output-envelope-continuation-20.ts";
import { evaluateFin03OutputEnvelopeContinuation19 } from "./fin03-output-envelope-continuation-19.ts";
import { evaluateFin03OutputEnvelopeContinuation18 } from "./fin03-output-envelope-continuation-18.ts";
import { evaluateFin03OutputEnvelopeContinuation17 } from "./fin03-output-envelope-continuation-17.ts";
import { evaluateFin03OutputEnvelopeContinuation16 } from "./fin03-output-envelope-continuation-16.ts";
import { evaluateFin03OutputEnvelopeContinuation15 } from "./fin03-output-envelope-continuation-15.ts";
import { evaluateFin03OutputEnvelopeContinuation14 } from "./fin03-output-envelope-continuation-14.ts";
import { evaluateFin03OutputEnvelopeContinuation13 } from "./fin03-output-envelope-continuation-13.ts";
import { evaluateFin03OutputEnvelopeContinuation12 } from "./fin03-output-envelope-continuation-12.ts";
import { evaluateFin03OutputEnvelopeContinuation11 } from "./fin03-output-envelope-continuation-11.ts";
import { evaluateFin03OutputEnvelopeContinuation10 } from "./fin03-output-envelope-continuation-10.ts";
import { evaluateFin03OutputEnvelopeContinuation9 } from "./fin03-output-envelope-continuation-9.ts";
import { evaluateFin03OutputEnvelopeContinuation8 } from "./fin03-output-envelope-continuation-8.ts";
import { evaluateFin03OutputEnvelopeContinuation7 } from "./fin03-output-envelope-continuation-7.ts";
import { decideFin03OutputEnvelopeContinuation2 as produce304 } from "./fin03-output-envelope-continuation-2.ts";
import { decideFin03OutputEnvelopeContinuation3 as produce306 } from "./fin03-output-envelope-continuation-3.ts";
import { decideFin03OutputEnvelopeContinuation4 as produce308 } from "./fin03-output-envelope-continuation-4.ts";
import { decideFin03OutputEnvelopeContinuation5 as produce309 } from "./fin03-output-envelope-continuation-5.ts";
import { decideFin03OutputEnvelopeContinuation6 as produce310 } from "./fin03-output-envelope-continuation-6.ts";
import { decideBoundaryAnchorCustodyDigestTelemetryIntegrityResultEnvelopeIntegrityOutputIntegrityOutputEnvelopeIntegrity as produce303 } from "./refund-submission-manual-reconciliation-boundary-anchor-custody-digest-telemetry-integrity-result-envelope-integrity-output-integrity-output-envelope-decision-contract-integrity-decision-contract.ts";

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
const valid22 = evaluateFin03OutputEnvelopeContinuation22(valid21);
const valid23 = evaluateFin03OutputEnvelopeContinuation23(valid22);
const valid24 = evaluateFin03OutputEnvelopeContinuation24(valid23);
const valid25 = evaluateFin03OutputEnvelopeContinuation25(valid24);
const valid26 = evaluateFin03OutputEnvelopeContinuation26(valid25);
const valid27 = evaluateFin03OutputEnvelopeContinuation27(valid26);
const valid28 = evaluateFin03OutputEnvelopeContinuation28(valid27);
const valid29 = evaluateFin03OutputEnvelopeContinuation29(valid28);
const valid30 = evaluateFin03OutputEnvelopeContinuation30(valid29);

function assertDeny(value: Fin03OutputEnvelopeContinuation31Decision) {
  assertEquals(value.scope, "fin03_output_envelope_continuation_31");
  assertEquals(value.allowed, false);
  assertEquals(value.reasons, FIN03_OUTPUT_ENVELOPE_CONTINUATION_31_REASONS);
  assertEquals(value.reasons, [
    "continuation_31_frozen_deny_only",
    "continuation_30_frozen_deny_only",
    "fin03_incomplete_unverified",
    "execution_no_go",
    "no_execution_authority",
  ]);
  assertEquals(value.denyFields.evidenceDigestFormat, "unverified");
  assertEquals(value.denyFields.execution, "not_attempted");
  for (const [key, field] of Object.entries(value.denyFields)) {
    if (key.endsWith("Allowed") || key.endsWith("Verified") || key.endsWith("Trusted") ||
      key === "evidenceAccepted" || key === "snapshotTrusted" || key === "settlementAuthorized") {
      assertEquals(field, false, key);
    }
  }
  assertEquals(Object.isFrozen(value), true);
  assertEquals(Object.isFrozen(value.reasons), true);
  assertEquals(Object.isFrozen(value.denyFields), true);
}

Deno.test("continuation-30 exact frozen deny envelope evaluates to complete continuation-31 deny contract", () => {
  const result = evaluateFin03OutputEnvelopeContinuation31(valid30);
  assertDeny(result);
  assertEquals(result.priorOutputEnvelopeContinuation30Checked, true);
  assertEquals(result.priorOutputEnvelopeContinuation30Valid, true);
  assertEquals(result.decisionOutputEnvelopeContinuation31Checked, true);
});

Deno.test("mutable, forged, contradictory, extra-key and hostile continuation-30 envelopes fail closed", () => {
  const invalid = [
    { ...valid30 },
    Object.freeze({ ...valid30, scope: "forged" }),
    Object.freeze({ ...valid30, allowed: true }),
    Object.freeze({ ...valid30, priorOutputEnvelopeContinuation29Checked: false }),
    Object.freeze({ ...valid30, priorOutputEnvelopeContinuation29Valid: false }),
    Object.freeze({ ...valid30, decisionOutputEnvelopeContinuation30Checked: false }),
    Object.freeze({ ...valid30, extra: true }),
    Object.freeze({ ...valid30, [Symbol("extra")]: true }),
    Object.freeze({ ...valid30, reasons: Object.freeze(["forged"]) }),
    Object.freeze({ ...valid30, denyFields: Object.freeze({ ...valid29.denyFields }) }),
    null, undefined, [], Object.create(null),
  ];
  for (const input of invalid) {
    const result = evaluateFin03OutputEnvelopeContinuation31(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation30Checked, false);
    assertEquals(result.priorOutputEnvelopeContinuation30Valid, false);
  }
  let reads = 0;
  const accessor = { ...valid30 };
  Object.defineProperty(accessor, "scope", { get() { reads++; throw new Error("getter"); }, enumerable: true });
  const accessorResult = evaluateFin03OutputEnvelopeContinuation31(Object.freeze(accessor));
  assertDeny(accessorResult);
  assertEquals(accessorResult.priorOutputEnvelopeContinuation30Valid, false);
  assertEquals(reads, 0);
  const hostile = [
    new Proxy(valid30, { getPrototypeOf() { throw new Error("prototype"); } }),
    new Proxy(valid30, { ownKeys() { throw new Error("keys"); } }),
    new Proxy(valid30, { getOwnPropertyDescriptor() { throw new Error("descriptor"); } }),
  ];
  for (const input of hostile) {
    const result = evaluateFin03OutputEnvelopeContinuation31(input);
    assertDeny(result);
    assertEquals(result.priorOutputEnvelopeContinuation30Valid, false);
  }
  const revoked = Proxy.revocable(valid30, {});
  revoked.revoke();
  assertEquals(evaluateFin03OutputEnvelopeContinuation31(revoked.proxy).priorOutputEnvelopeContinuation30Valid, false);
});

Deno.test("continuation-31 exported policy constant is deeply frozen and deny-only", () => {
  assertEquals(FIN03_OUTPUT_ENVELOPE_CONTINUATION_31.reasons, FIN03_OUTPUT_ENVELOPE_CONTINUATION_31_REASONS);
  assertEquals(Object.is(FIN03_OUTPUT_ENVELOPE_CONTINUATION_31.reasons, FIN03_OUTPUT_ENVELOPE_CONTINUATION_30.reasons), false);
  assertEquals(FIN03_OUTPUT_ENVELOPE_CONTINUATION_31.reasons, [
    "continuation_31_frozen_deny_only",
    "continuation_30_frozen_deny_only",
    "fin03_incomplete_unverified",
    "execution_no_go",
    "no_execution_authority",
  ]);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_31), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_31_REASONS), true);
  assertEquals(Object.isFrozen(FIN03_OUTPUT_ENVELOPE_CONTINUATION_31.denyFields), true);
});
