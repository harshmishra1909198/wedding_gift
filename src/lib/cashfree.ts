import { createHmac, timingSafeEqual } from "crypto";

export function cashfreeEnabled() {
  return process.env.FEATURE_CASHFREE === "true" && Boolean(process.env.CASHFREE_APP_ID && process.env.CASHFREE_SECRET_KEY);
}

export function cashfreeBaseUrl() {
  return process.env.CASHFREE_ENVIRONMENT === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg";
}

export async function cashfreeRequest(path: string, init?: RequestInit) {
  if (!cashfreeEnabled()) throw new Error("Cashfree payments are not configured.");
  const response = await fetch(`${cashfreeBaseUrl()}${path}`, {
    ...init,
    headers: {
      "x-client-id": process.env.CASHFREE_APP_ID!,
      "x-client-secret": process.env.CASHFREE_SECRET_KEY!,
      "x-api-version": "2025-01-01",
      "Content-Type": "application/json",
      ...init?.headers
    },
    cache: "no-store"
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("Cashfree could not process this request. Please try again.");
  return result;
}

export function verifyCashfreeWebhook(rawBody: string, timestamp: string | null, signature: string | null) {
  const secret = process.env.CASHFREE_SECRET_KEY;
  if (!secret || !timestamp || !signature || !/^\d+$/.test(timestamp)) return false;
  const expected = createHmac("sha256", secret).update(timestamp + rawBody).digest("base64");
  const actual = Buffer.from(signature);
  return actual.length === Buffer.byteLength(expected) && timingSafeEqual(actual, Buffer.from(expected));
}
