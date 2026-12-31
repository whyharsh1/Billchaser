import DodoPayments from "dodopayments";

function getDodoConfig() {
  const apiKey = process.env.DODO_PAYMENTS_API_KEY;

  if (!apiKey) {
    throw new Error("DODO_PAYMENTS_API_KEY is not configured.");
  }

  const environment =
    process.env.DODO_PAYMENTS_ENVIRONMENT;

  if (
    environment !== "test_mode" &&
    environment !== "live_mode"
  ) {
    throw new Error(
      "DODO_PAYMENTS_ENVIRONMENT must be test_mode or live_mode."
    );
  }

  const baseUrl =
    environment === "test_mode"
      ? "https://test.dodopayments.com"
      : "https://live.dodopayments.com";

  return { apiKey, environment, baseUrl } as const;
}

export function getDodoClient() {
  const { apiKey, environment } = getDodoConfig();

  return new DodoPayments({
    bearerToken: apiKey,
    environment,
    webhookKey:
      process.env.DODO_PAYMENTS_WEBHOOK_KEY || null,
  });
}

export type DodoCheckoutState = {
  id: string;
  expires_at?: string | null;
  payment_id?: string | null;
  payment_status?: string | null;
};

async function requestDodoCheckout(
  sessionId: string,
  expire: boolean
): Promise<DodoCheckoutState> {
  const { apiKey, baseUrl } = getDodoConfig();

  const url =
    `${baseUrl}/checkouts/${encodeURIComponent(sessionId)}` +
    (expire ? "/expire" : "");

  const response = await fetch(url, {
    method: expire ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      ...(expire
        ? {
            "X-Idempotency-Key":
              `expire-${sessionId}`,
          }
        : {}),
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(
      `Dodo checkout request failed: HTTP ${response.status}`
    );
  }

  const data =
    (await response.json()) as DodoCheckoutState;

  if (data.id !== sessionId) {
    throw new Error("Dodo checkout identity mismatch.");
  }

  return data;
}

export function retrieveDodoCheckout(sessionId: string) {
  return requestDodoCheckout(sessionId, false);
}

export function expireDodoCheckout(sessionId: string) {
  return requestDodoCheckout(sessionId, true);
}

export function isDodoCheckoutExpiredWithoutPayment(
  checkout: DodoCheckoutState
) {
  const expiresAt = Date.parse(
    checkout.expires_at || ""
  );

  return (
    Number.isFinite(expiresAt) &&
    expiresAt <= Date.now() &&
    checkout.payment_id === null &&
    checkout.payment_status === null
  );
}