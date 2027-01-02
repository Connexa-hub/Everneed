// Offline FIN-03 webhook composition contract.
// This composes authenticated envelope evidence, tuple correlation, and the
// one-use replay reservation. It does not confirm, process, allocate, or journal.
import {
  compareProviderRefundCorrelation,
  type ExpectedProviderRefund,
  type ProviderRefundCorrelationResult,
} from "./index.ts";
import {
  isAuthenticatedProviderWebhookEvidence,
  type ExpectedProviderWebhookEvent,
} from "./webhook-verifier.ts";
import {
  decideAuthenticatedWebhookReplay,
  type ClaimProviderWebhookEventId,
  type ReplayGuardDecision,
} from "./webhook-replay-guard.ts";

export type WebhookHandlerCompositionInput = {
  evidence: unknown;
  expectedEvent: ExpectedProviderWebhookEvent;
  expectedRefund: ExpectedProviderRefund;
  correlationEvidence: unknown;
  claimEventId: ClaimProviderWebhookEventId;
  nowMs: number;
  maxAgeMs: number;
};

type CorrelationFailure = Extract<ProviderRefundCorrelationResult, { matched: false }>;

export type WebhookHandlerCompositionOutcome =
  | {
      outcome: "reconciliation_required";
      event_id: string;
      correlation: "matched_untrusted";
      limitation: "provider_provenance_unverified";
    }
  | { outcome: "duplicate"; reason: "event_id_already_claimed" }
  | {
      outcome: "rejected";
      stage: "input";
      reason: "malformed_input" | "invalid_expected_refund";
    }
  | {
      outcome: "rejected";
      stage: "envelope";
      reason: "unverified_evidence";
    }
  | {
      outcome: "rejected";
      stage: "correlation";
      reason: CorrelationFailure["reason"];
    }
  | {
      outcome: "rejected";
      stage: "replay";
      reason: Extract<ReplayGuardDecision, { decision: "stale_or_invalid" }>["reason"];
    };

/**
 * Compose the existing offline FIN-03 evidence contracts in fail-closed order:
 * 1) require genuine #208 authenticated-envelope evidence;
 * 2) compare the supplied refund tuple (equality is not provider trust);
 * 3) reserve the event ID through #209's injected atomic one-use claim.
 *
 * A successful result is reconciliation_required only. This union has no
 * confirmed, processed, allocated, or journalled outcome and this function
 * never calls the trusted-confirmation resolver.
 */
export async function composeOfflineWebhookHandler(
  value: unknown,
): Promise<WebhookHandlerCompositionOutcome> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return { outcome: "rejected", stage: "input", reason: "malformed_input" };
  }

  const input = value as Partial<WebhookHandlerCompositionInput>;
  if (!isAuthenticatedProviderWebhookEvidence(input.evidence)) {
    return { outcome: "rejected", stage: "envelope", reason: "unverified_evidence" };
  }

  const expectedRefund = input.expectedRefund as ExpectedProviderRefund | undefined;
  if (expectedRefund === null || typeof expectedRefund !== "object" ||
      typeof expectedRefund.provider_reference !== "string" ||
      expectedRefund.provider_reference.length < 1 ||
      expectedRefund.provider_reference.length > 200 ||
      expectedRefund.provider_reference.trim() !== expectedRefund.provider_reference ||
      typeof expectedRefund.amount_minor !== "number" ||
      !Number.isSafeInteger(expectedRefund.amount_minor) ||
      expectedRefund.amount_minor <= 0 ||
      typeof expectedRefund.currency !== "string" ||
      !/^[A-Z]{3}$/.test(expectedRefund.currency)) {
    return { outcome: "rejected", stage: "input", reason: "invalid_expected_refund" };
  }

  // This is a pure tuple comparison, not provenance or trusted confirmation.
  const correlation = compareProviderRefundCorrelation(
    expectedRefund,
    input.correlationEvidence,
  );
  if (!correlation.matched) {
    return {
      outcome: "rejected",
      stage: "correlation",
      reason: correlation.reason,
    };
  }

  const replay = await decideAuthenticatedWebhookReplay({
    evidence: input.evidence,
    expectedEvent: input.expectedEvent as ExpectedProviderWebhookEvent,
    claimEventId: input.claimEventId as ClaimProviderWebhookEventId,
    nowMs: input.nowMs as number,
    maxAgeMs: input.maxAgeMs as number,
  });

  if (replay.decision === "duplicate") {
    return { outcome: "duplicate", reason: "event_id_already_claimed" };
  }
  if (replay.decision === "stale_or_invalid") {
    return { outcome: "rejected", stage: "replay", reason: replay.reason };
  }

  return {
    outcome: "reconciliation_required",
    event_id: replay.event_id,
    correlation: "matched_untrusted",
    limitation: "provider_provenance_unverified",
  };
}
