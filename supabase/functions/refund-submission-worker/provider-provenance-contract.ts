// FIN-03 offline provider-provenance contract.
//
// Provider identity and refund claims arriving from a webhook payload are
// caller/provider-asserted data only. Neither a matching HMAC envelope nor
// field equality in another module makes these claims trusted provider
// provenance. This module has no trusted-evidence issuer and performs no IO.

export type UntrustedProviderProvenanceClaims = Readonly<{
  trust: "untrusted";
  provenance: "caller_asserted";
  asserted_provider_id: string;
  claims: Readonly<{
    event_id: string;
    event_type: string;
    timestamp_seconds: number;
    provider_reference: string;
    amount_minor: number;
    currency: string;
    provider_reported_status: string;
  }>;
  limitation: "trusted_provider_issuer_unavailable";
}>;

function boundedIdentifier(value: unknown, maxLength: number): value is string {
  return typeof value === "string" &&
    value.length > 0 &&
    value.length <= maxLength &&
    value.trim() === value &&
    !/[\u0000-\u001f\u007f]/.test(value);
}

/**
 * Copies a narrowly defined provider identity/claim tuple into an explicitly
 * untrusted representation. Input trust/provenance/confirmation properties
 * are ignored and never copied. A valid shape is not authentication.
 */
export function normalizeUntrustedProviderProvenanceClaims(
  value: unknown,
): UntrustedProviderProvenanceClaims | null {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const input = value as Record<string, unknown>;
  const providerId = input.provider_id;
  const eventId = input.event_id;
  const eventType = input.event_type;
  const timestamp = input.timestamp_seconds;
  const reference = input.provider_reference;
  const amount = input.amount_minor;
  const currency = input.currency;
  const status = input.status;

  if (!boundedIdentifier(providerId, 64) ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(providerId) ||
      !boundedIdentifier(eventId, 200) ||
      !boundedIdentifier(eventType, 100) ||
      typeof timestamp !== "number" ||
      !Number.isSafeInteger(timestamp) ||
      timestamp <= 0 ||
      !boundedIdentifier(reference, 200) ||
      typeof amount !== "number" ||
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      typeof currency !== "string" ||
      !/^[A-Z]{3}$/.test(currency) ||
      !boundedIdentifier(status, 64)) {
    return null;
  }

  return Object.freeze({
    trust: "untrusted" as const,
    provenance: "caller_asserted" as const,
    asserted_provider_id: providerId,
    claims: Object.freeze({
      event_id: eventId,
      event_type: eventType,
      timestamp_seconds: timestamp,
      provider_reference: reference,
      amount_minor: amount,
      currency,
      provider_reported_status: status,
    }),
    limitation: "trusted_provider_issuer_unavailable" as const,
  });
}
