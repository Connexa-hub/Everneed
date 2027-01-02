import { assertEquals } from "jsr:@std/assert@1";
import { decideBoundaryAnchorProvenanceCustodyAttestationConsistency as decide } from "./refund-submission-manual-reconciliation-boundary-anchor-provenance-custody-attestation-consistency-decision-contract.ts";

const prior = {
  boundaryAnchorAuthorityObservationWindowDecision: "boundary_anchor_authority_observation_window_manual_deny",
  priorAuthorityTemporalContainmentDecisionChecked: true, rootAuthorityEvidenceShapeChecked: true,
  terminalAuthorityEvidenceShapeChecked: true, observationInstantParsed: true,
  observationWithinRootWindowCompared: true, observationWithinTerminalWindowCompared: true,
  authorityObservationWindow: "unverified", trustedObservationTime: false, authorityFreshnessVerified: false,
  authorityVerified: false, delegationVerified: false, authorityEvidenceAccepted: false,
  provenanceTrusted: false, custodyTrusted: false, evidenceAccepted: false, settlementAuthorized: false,
  settlementAllowed: false, closureAllowed: false, evidencePersistenceAllowed: false, receiptIssueAllowed: false,
  replayConsumptionAllowed: false, queueingAllowed: false, notificationAllowed: false, dispatchAllowed: false,
  providerCallAllowed: false, releaseAllowed: false, retryAllowed: false, migrationAllowed: false,
  stagingWriteAllowed: false, productionWriteAllowed: false, execution: "not_attempted",
  reason: "authority_observation_window_not_verified",
};
function provenance(kind: "root" | "terminal", prefix: string) {
  return { anchorKind: kind, provenanceIdentity: prefix + "-provenance", evidenceIdentity: prefix + "-evidence",
    evidenceDigest: prefix + "-digest", custodianIdentity: prefix + "-custodian",
    observedAt: kind === "root" ? "2026-01-01T00:00:00.100Z" : "2026-01-02T00:00:00.100Z",
    provenanceState: "active" };
}
function attestation(kind: "root" | "terminal", prefix: string, overrides: Record<string, unknown> = {}) {
  return { anchorKind: kind, attestationIdentity: prefix + "-attestation", evidenceIdentity: prefix + "-evidence",
    evidenceDigest: prefix + "-digest", custodyEventIdentity: prefix + "-custody",
    custodianIdentity: prefix + "-custodian", authorityReference: "custody-policy-v1",
    authorityAttestedAt: kind === "root" ? "2026-01-01T00:00:00.150Z" : "2026-01-02T00:00:00.150Z",
    attestedAt: kind === "root" ? "2026-01-01T00:00:00.200Z" : "2026-01-02T00:00:00.200Z",
    validFrom: kind === "root" ? "2026-01-01T00:00:00.000Z" : "2026-01-02T00:00:00.000Z",
    validUntil: kind === "root" ? "2026-01-10T00:00:00.000Z" : "2026-01-05T00:00:00.000Z",
    revokedAt: null, attestationState: "active", ...overrides };
}
function run(r: unknown = provenance("root", "r"), ra: unknown = attestation("root", "r"),
  t: unknown = provenance("terminal", "t"), ta: unknown = attestation("terminal", "t"),
  p: unknown = prior, observed: unknown = "2026-01-03T00:00:00.000Z") {
  return decide(p, r, ra, t, ta, observed);
}
function denied(result: ReturnType<typeof decide>) {
  assertEquals(result.boundaryAnchorProvenanceCustodyAttestationConsistencyDecision,
    "boundary_anchor_provenance_custody_attestation_consistency_manual_deny");
  assertEquals(Object.isFrozen(result), true);
  assertEquals(result.execution, "not_attempted");
  for (const [key, value] of Object.entries(result)) if (typeof value === "boolean" && key.endsWith("Allowed")) {
    assertEquals(value, false, key);
  }
  for (const key of ["provenanceTrusted", "custodyTrusted", "custodyAttestationTrusted", "observationTimeTrusted",
    "authorityVerified", "evidenceAccepted", "snapshotTrusted"]) {
    assertEquals(result[key as keyof typeof result], false, key);
  }
}
Deno.test("matching root and terminal provenance attestations remain unverified and manually denied", () => {
  const result = run();
  assertEquals(result.reason, "boundary_anchor_provenance_custody_consistency_not_verified");
  assertEquals(result.rootProvenanceCustodyBindingCompared, true);
  assertEquals(result.terminalProvenanceCustodyBindingCompared, true);
  assertEquals(result.rootCustodyAttestationLifecycleCompared, true);
  assertEquals(result.terminalCustodyAttestationLifecycleCompared, true);
  assertEquals(result.crossAnchorIdentityDistinctnessCompared, true);
  denied(result);
});
Deno.test("provenance evidence identity, digest, and custodian must match each attestation", () => {
  assertEquals(run({ ...provenance("root", "r"), evidenceDigest: "substituted" }).reason,
    "boundary_anchor_provenance_custody_binding_inconsistent");
  assertEquals(run(provenance("root", "r"), attestation("root", "r"),
    provenance("terminal", "t"), attestation("terminal", "t", { custodianIdentity: "other" })).reason,
    "boundary_anchor_provenance_custody_binding_inconsistent");
});
Deno.test("attestation must be active and contain its attestation and observation instants", () => {
  assertEquals(run(provenance("root", "r"), attestation("root", "r", { attestationState: "revoked" })).reason,
    "boundary_anchor_custody_attestation_lifecycle_inconsistent");
  assertEquals(run(provenance("root", "r"), attestation("root", "r", { validUntil: "2026-01-02T00:00:00.000Z" })).reason,
    "boundary_anchor_custody_attestation_lifecycle_inconsistent");
  assertEquals(run(provenance("root", "r"), attestation("root", "r"),
    provenance("terminal", "t"), attestation("terminal", "t"), prior, "2026-01-01T00:00:00.050Z").reason,
    "boundary_anchor_custody_attestation_lifecycle_inconsistent");
});
Deno.test("provenance observation must precede authority attestation, which must precede custody attestation", () => {
  const root = provenance("root", "r");
  const rootCustody = attestation("root", "r");
  const terminal = provenance("terminal", "t");
  const terminalCustody = attestation("terminal", "t");
  assertEquals(run(root, { ...rootCustody, authorityAttestedAt: "2026-01-01T00:00:00.050Z" }).reason,
    "boundary_anchor_custody_attestation_lifecycle_inconsistent");
  assertEquals(run(root, { ...rootCustody, attestedAt: "2026-01-01T00:00:00.125Z" }).reason,
    "boundary_anchor_custody_attestation_lifecycle_inconsistent");
  assertEquals(run({ ...root, observedAt: "2026-01-01T00:00:00.250Z" }, rootCustody).reason,
    "boundary_anchor_custody_attestation_lifecycle_inconsistent");
  assertEquals(run(root, rootCustody, terminal,
    { ...terminalCustody, authorityAttestedAt: "2026-01-02T00:00:00.050Z" }).reason,
    "boundary_anchor_custody_attestation_lifecycle_inconsistent");
});
Deno.test("cross-anchor provenance, attestation, and custody event identities cannot be reused", () => {
  const reused = { ...attestation("terminal", "t"), attestationIdentity: "r-attestation" };
  assertEquals(run(provenance("root", "r"), attestation("root", "r"),
    provenance("terminal", "t"), reused).reason, "boundary_anchor_provenance_custody_binding_inconsistent");
});
Deno.test("malformed prior, timestamp, and hostile evidence fail closed", () => {
  assertEquals(run(provenance("root", "r"), attestation("root", "r"),
    provenance("terminal", "t"), attestation("terminal", "t"), null).reason, "malformed_or_hostile_input");
  assertEquals(run(provenance("root", "r"), attestation("root", "r"),
    provenance("terminal", "t"), attestation("terminal", "t"), prior, "2026-02-30T00:00:00.000Z").reason,
    "malformed_or_hostile_input");
  const proxy = new Proxy(provenance("root", "r"), { ownKeys() { throw new Error("hostile proxy"); } });
  assertEquals(run(proxy).reason, "malformed_or_hostile_input");
});
Deno.test("telemetry reports only stages reached before each deny boundary", () => {
  const flags = (result: ReturnType<typeof decide>) => ({
    prior: result.priorObservationWindowDecisionChecked,
    root: result.rootProvenanceShapeChecked,
    terminal: result.terminalProvenanceShapeChecked,
    rootAttestation: result.rootCustodyAttestationShapeChecked,
    terminalAttestation: result.terminalCustodyAttestationShapeChecked,
    rootBinding: result.rootProvenanceCustodyBindingCompared,
    terminalBinding: result.terminalProvenanceCustodyBindingCompared,
    rootLifecycle: result.rootCustodyAttestationLifecycleCompared,
    terminalLifecycle: result.terminalCustodyAttestationLifecycleCompared,
    rootChronology: result.rootCustodyAttestationChronologyCompared,
    terminalChronology: result.terminalCustodyAttestationChronologyCompared,
    distinct: result.crossAnchorIdentityDistinctnessCompared,
    consistency: result.custodyAttestationConsistencyChecked,
  });
  assertEquals(flags(run(provenance("root", "r"), attestation("root", "r"),
    provenance("terminal", "t"), attestation("terminal", "t"), null)),
    { prior:false, root:false, terminal:false, rootAttestation:false, terminalAttestation:false,
      rootBinding:false, terminalBinding:false, rootLifecycle:false, terminalLifecycle:false,
      rootChronology:false, terminalChronology:false, distinct:false, consistency:false });
  const badPrior = { ...prior, authorityObservationWindow: "invalid" };
  assertEquals(flags(run(provenance("root", "r"), attestation("root", "r"),
    provenance("terminal", "t"), attestation("terminal", "t"), badPrior)).prior, false);
  const badRoot = { ...provenance("root", "r"), extra: true };
  const rootBlocked = flags(run(badRoot));
  assertEquals(rootBlocked.prior, true);
  assertEquals(rootBlocked.root, false);
  assertEquals(rootBlocked.terminal, false);
  assertEquals(rootBlocked.consistency, false);
  const terminalBlocked = flags(run(provenance("root", "r"), attestation("root", "r"),
    { ...provenance("terminal", "t"), extra: true }));
  assertEquals(terminalBlocked.root, true);
  assertEquals(terminalBlocked.terminal, false);
  assertEquals(terminalBlocked.rootAttestation, false);
  const rootAttestationBlocked = flags(run(provenance("root", "r"),
    { ...attestation("root", "r"), extra: true }));
  assertEquals(rootAttestationBlocked.terminal, true);
  assertEquals(rootAttestationBlocked.rootAttestation, false);
  assertEquals(rootAttestationBlocked.terminalAttestation, false);
  const terminalAttestationBlocked = flags(run(provenance("root", "r"), attestation("root", "r"),
    provenance("terminal", "t"), { ...attestation("terminal", "t"), extra: true }));
  assertEquals(terminalAttestationBlocked.rootAttestation, true);
  assertEquals(terminalAttestationBlocked.terminalAttestation, false);
  assertEquals(terminalAttestationBlocked.rootBinding, false);
  const rootChronologyBlocked = flags(run(provenance("root", "r"),
    { ...attestation("root", "r"), attestedAt: "2026-01-01T00:00:00.125Z" }));
  assertEquals(rootChronologyBlocked.rootChronology, false);
  assertEquals(rootChronologyBlocked.terminalChronology, false);
  const terminalChronologyBlocked = flags(run(provenance("root", "r"), attestation("root", "r"),
    provenance("terminal", "t"), { ...attestation("terminal", "t"), attestedAt: "2026-01-02T00:00:00.125Z" }));
  assertEquals(terminalChronologyBlocked.rootChronology, true);
  assertEquals(terminalChronologyBlocked.terminalChronology, false);
  const terminalLifecycleBlocked = flags(run(provenance("root", "r"), attestation("root", "r"),
    provenance("terminal", "t"), attestation("terminal", "t", { attestationState: "revoked" })));
  assertEquals(terminalLifecycleBlocked.rootLifecycle, true);
  assertEquals(terminalLifecycleBlocked.terminalLifecycle, false);
  assertEquals(terminalLifecycleBlocked.rootChronology, false);
  assertEquals(terminalLifecycleBlocked.terminalChronology, false);
  const rootLifecycleBlocked = flags(run(provenance("root", "r"),
    attestation("root", "r", { attestationState: "revoked" })));
  assertEquals(rootLifecycleBlocked.rootLifecycle, false);
  assertEquals(rootLifecycleBlocked.terminalLifecycle, false);
  assertEquals(rootLifecycleBlocked.rootChronology, false);
  const inactiveAndRevoked = flags(run(
    { ...provenance("root", "r"), provenanceState: "inactive" },
    attestation("root", "r", { revokedAt: "2026-01-02T00:00:00.000Z", attestationState: "revoked" })));
  assertEquals(inactiveAndRevoked.rootLifecycle, false);
  assertEquals(inactiveAndRevoked.terminalLifecycle, false);
  const rootTimestampMalformed = flags(run(
    { ...provenance("root", "r"), observedAt: "not-a-time" }));
  assertEquals(rootTimestampMalformed.rootChronology, false);
  assertEquals(rootTimestampMalformed.terminalChronology, false);
  const terminalTimestampMalformed = flags(run(provenance("root", "r"), attestation("root", "r"),
    { ...provenance("terminal", "t"), observedAt: "not-a-time" }));
  assertEquals(terminalTimestampMalformed.rootChronology, true);
  assertEquals(terminalTimestampMalformed.terminalChronology, false);
  const bindingBlocked = flags(run({ ...provenance("root", "r"), evidenceDigest: "wrong" }));
  assertEquals(bindingBlocked.rootLifecycle, true);
  assertEquals(bindingBlocked.rootBinding, true);
  assertEquals(bindingBlocked.terminalBinding, false);
  assertEquals(bindingBlocked.distinct, false);
  assertEquals(bindingBlocked.consistency, false);
  const distinctBlocked = flags(run(provenance("root", "r"), attestation("root", "r"),
    provenance("terminal", "t"), { ...attestation("terminal", "t"), attestationIdentity: "r-attestation" }));
  assertEquals(distinctBlocked.rootBinding, true);
  assertEquals(distinctBlocked.terminalBinding, true);
  assertEquals(distinctBlocked.distinct, true);
  assertEquals(distinctBlocked.consistency, false);
  assertEquals(flags(run()).consistency, true);
});
Deno.test("extra string and symbol keys and accessors are rejected without getter invocation", () => {
  let reads = 0;
  const extraString = { ...provenance("root", "r"), extra: true };
  const extraSymbol = { ...provenance("root", "r"), [Symbol("unexpected")]: true };
  const accessor = Object.defineProperty(provenance("root", "r"), "custodianIdentity", {
    get() { reads++; throw new Error("getter must not run"); }, enumerable: true,
  });
  for (const candidate of [extraString, extraSymbol, accessor]) {
    assertEquals(run(candidate).reason, "malformed_or_hostile_input");
  }
  assertEquals(reads, 0);
});
