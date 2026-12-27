import { randomUUID } from "node:crypto";
import { z } from "zod";

export const verifiedRecipient = z.object({
  upiId: z.string().min(1), upiName: z.string().trim().min(1).max(120),
  environment: z.enum(["sandbox", "production"])
});

export async function verifyRecipient(upiId: string, actor: string) {
  const clientId = process.env.CASHFREE_SECURE_ID_CLIENT_ID?.trim();
  const secret = process.env.CASHFREE_SECURE_ID_CLIENT_SECRET?.trim();
  const environment = process.env.CASHFREE_SECURE_ID_ENVIRONMENT ?? "sandbox";
  if (!clientId || !secret) {
    const missing = [!clientId && "CASHFREE_SECURE_ID_CLIENT_ID", !secret && "CASHFREE_SECURE_ID_CLIENT_SECRET"].filter(Boolean);
    throw new Error(`Missing on the running server: ${missing.join(", ")}. Set the Secure ID credentials and restart or redeploy the app.`);
  }
  if (!["sandbox", "production"].includes(environment)) {
    throw new Error("Set CASHFREE_SECURE_ID_ENVIRONMENT to sandbox or production on the running server.");
  }
  const host = environment === "production" ? "api.cashfree.com" : "sandbox.cashfree.com";
  const id = randomUUID();
  const response = await fetch(`https://${host}/verification/upi/penny-drop`, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(15000),
    headers: { "content-type": "application/json", "x-api-version": "2024-12-01", "x-client-id": clientId, "x-client-secret": secret },
    body: JSON.stringify({ verification_id: id, vpa: upiId, merchant_user_id: actor,
      user_consent: { obtained: true, type: "EXPLICIT", timestamp: new Date().toISOString(), purpose: "Verify the event host's UPI payment recipient." } })
  });
  if (!response.ok) {
    const failure = await response.json().catch(() => null);
    if (failure?.code === "ip_validation_failed") {
      throw new Error(`Cashfree rejected the server IP. Add its public IPv4 in Secure ID (${environment}) → Developers → Two-Factor Authentication → IP Whitelist.`);
    }
    const code = typeof failure?.code === "string" && /^[a-z][a-z0-9_.-]{0,79}$/i.test(failure.code)
      ? failure.code : "no_error_code";
    throw new Error(`Cashfree verification failed (${environment}, HTTP ${response.status}, ${code}). Verification ID: ${id}`);
  }
  const data = await response.json();
  if (data.status !== "VALID" || data.verification_id !== id || typeof data.vpa !== "string" || data.vpa.toLowerCase() !== upiId.toLowerCase() || !data.name_at_bank?.trim()) {
    throw new Error("Cashfree could not verify an active recipient and bank name for this UPI ID.");
  }
  return verifiedRecipient.parse({ upiId: data.vpa, upiName: data.name_at_bank, environment });
}
