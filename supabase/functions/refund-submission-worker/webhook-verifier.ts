// Pure/offline provider webhook envelope verification contract.
// Paystack's existing handler in supabase/functions/paystack/index.ts uses
// HMAC-SHA512 over the raw request body and a hex x-paystack-signature.
// This module accepts all inputs (including the signing secret and clock)
// explicitly; it performs no environment, network, persistence, or logging IO.

export type ExpectedProviderWebhookEvent = {
  event_id: string;
  event_type: string;
};

export type AuthenticatedProviderWebhookEvidence = Readonly<{
  kind: "authenticated_event";
  event_id: string;
  event_type: string;
  timestamp_seconds: number;
  /** Immutable parsed snapshot of the exact raw bytes covered by the HMAC. */
  payload: Readonly<Record<string, unknown>>;
}>;

export type ProviderWebhookVerificationResult =
  | { accepted: true; evidence: AuthenticatedProviderWebhookEvidence }
  | {
      accepted: false;
      rejection:
        | "missing_signature"
        | "malformed_signature"
        | "invalid_secret"
        | "invalid_timestamp"
        | "stale_timestamp"
        | "future_timestamp"
        | "invalid_body"
        | "event_id_mismatch"
        | "event_type_mismatch"
        | "ambiguous_event_type"
        | "signature_mismatch";
    };

// Runtime identity, not caller-supplied fields or a forgeable structural type,
// is required by downstream code to recognize evidence created by this verifier.
const authenticatedEvidence = new WeakSet<object>();

function deepFreezeJson(value: unknown): unknown {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value as Record<string, unknown>)) {
      deepFreezeJson(child);
    }
    Object.freeze(value);
  }
  return value;
}

function decodeHexSignature(signature: string): Uint8Array | null {
  // HMAC-SHA512 produces exactly 64 bytes / 128 lowercase-or-uppercase hex chars.
  if (!/^[0-9a-fA-F]{128}$/.test(signature)) return null;
  const bytes = new Uint8Array(64);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(signature.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function constantTimeEqual(expected: Uint8Array, supplied: Uint8Array): boolean {
  if (expected.length !== supplied.length) return false;
  let difference = 0;
  for (let i = 0; i < expected.length; i++) {
    difference |= expected[i] ^ supplied[i];
  }
  return difference === 0;
}

/**
 * Verifies an event envelope using HMAC-SHA512 over the exact raw body bytes.
 * The JSON body must contain event_id, event_type and timestamp (Unix seconds).
 * A valid result is authenticated-event evidence only, never refund confirmation.
 *
 * signingSecret, nowMs and freshnessWindowMs are injected. The secret is never
 * read from an environment and is never included in errors, results, or logs.
 */
export async function verifyProviderWebhookEnvelope(
  rawBody: Uint8Array,
  signatureHex: string | null,
  expectedEvent: ExpectedProviderWebhookEvent,
  signingSecret: string,
  nowMs: number,
  freshnessWindowMs: number,
): Promise<ProviderWebhookVerificationResult> {
  if (signatureHex === null || signatureHex.length === 0) {
    return { accepted: false, rejection: "missing_signature" };
  }
  const suppliedSignature = decodeHexSignature(signatureHex);
  if (!suppliedSignature) {
    return { accepted: false, rejection: "malformed_signature" };
  }
  if (typeof signingSecret !== "string" || signingSecret.length === 0) {
    return { accepted: false, rejection: "invalid_secret" };
  }
  if (!Number.isFinite(nowMs) || !Number.isSafeInteger(nowMs) ||
      !Number.isFinite(freshnessWindowMs) || !Number.isSafeInteger(freshnessWindowMs) ||
      freshnessWindowMs <= 0) {
    return { accepted: false, rejection: "invalid_timestamp" };
  }

  let envelope: Record<string, unknown>;
  try {
    const decoded = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(rawBody));
    if (decoded === null || typeof decoded !== "object" || Array.isArray(decoded)) {
      return { accepted: false, rejection: "invalid_body" };
    }
    envelope = decoded as Record<string, unknown>;
  } catch {
    return { accepted: false, rejection: "invalid_body" };
  }

  if (Object.prototype.hasOwnProperty.call(envelope, "event")) {
    return { accepted: false, rejection: "ambiguous_event_type" };
  }
  if (typeof envelope.event_id !== "string" || envelope.event_id.length === 0 ||
      typeof envelope.event_type !== "string" || envelope.event_type.length === 0 ||
      typeof envelope.timestamp !== "number" || !Number.isSafeInteger(envelope.timestamp)) {
    return { accepted: false, rejection: "invalid_body" };
  }
  if (envelope.event_id !== expectedEvent.event_id) {
    return { accepted: false, rejection: "event_id_mismatch" };
  }
  if (envelope.event_type !== expectedEvent.event_type) {
    return { accepted: false, rejection: "event_type_mismatch" };
  }

  const timestampMs = envelope.timestamp * 1000;
  if (!Number.isSafeInteger(timestampMs)) {
    return { accepted: false, rejection: "invalid_timestamp" };
  }
  const delta = timestampMs - nowMs;
  if (delta < -freshnessWindowMs) {
    return { accepted: false, rejection: "stale_timestamp" };
  }
  if (delta > freshnessWindowMs) {
    return { accepted: false, rejection: "future_timestamp" };
  }

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(signingSecret),
      { name: "HMAC", hash: "SHA-512" },
      false,
      ["sign"],
    );
    // Copy into an owned ArrayBuffer so WebCrypto receives a non-shared BufferSource.
    const bodyBuffer = new ArrayBuffer(rawBody.byteLength);
    new Uint8Array(bodyBuffer).set(rawBody);
    const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, bodyBuffer));
    if (!constantTimeEqual(mac, suppliedSignature)) {
      return { accepted: false, rejection: "signature_mismatch" };
    }
  } catch {
    return { accepted: false, rejection: "invalid_secret" };
  }

  // The payload snapshot is the parsed content of the exact bytes just HMAC-
  // verified. Freeze recursively so downstream correlation cannot be changed.
  deepFreezeJson(envelope);
  const evidence = Object.freeze({
    kind: "authenticated_event" as const,
    event_id: envelope.event_id,
    event_type: envelope.event_type,
    timestamp_seconds: envelope.timestamp,
    payload: envelope as Readonly<Record<string, unknown>>,
  });
  authenticatedEvidence.add(evidence);
  return { accepted: true, evidence };
}

export function isAuthenticatedProviderWebhookEvidence(
  value: unknown,
): value is AuthenticatedProviderWebhookEvidence {
  return value !== null && typeof value === "object" && authenticatedEvidence.has(value);
}
