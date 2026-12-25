import { createHmac } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/cashfree/webhook/route";

const db = vi.hoisted(() => ({ findUnique: vi.fn(), updateMany: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { cashfreeContribution: db } }));
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("FEATURE_CASHFREE", "true");
  vi.stubEnv("CASHFREE_APP_ID", "fixture");
  vi.stubEnv("CASHFREE_SECRET_KEY", "test-secret");
  db.findUnique.mockResolvedValue({ id: "fixture", amount: "501.25" });
});
afterEach(() => vi.unstubAllEnvs());

function delivery(amount = 501.25, type = "PAYMENT_SUCCESS_WEBHOOK") {
  const body = JSON.stringify({ type, data: {
    order: { order_id: "fixture", order_amount: 501.25, order_currency: "INR" },
    payment: { cf_payment_id: "123", payment_status: "SUCCESS", payment_amount: amount, payment_currency: "INR" }
  } });
  const timestamp = String(Date.now());
  return new Request("http://localhost/api/cashfree/webhook", { method: "POST", body, headers: {
    "x-webhook-timestamp": timestamp, "x-webhook-signature": createHmac("sha256", "test-secret").update(timestamp + body).digest("base64")
  } });
}
it("acknowledges repeated successes and only updates active orders", async () => {
  for (let i = 0; i < 2; i++) expect((await POST(delivery())).status).toBe(200);
  expect(db.updateMany).toHaveBeenCalledWith({ where: { id: "fixture", status: "ACTIVE" }, data: { status: "PAID", gatewayPaymentId: "123", paidAt: expect.any(Date) } });
});
it("rejects an incorrect amount and ignores unrelated events", async () => {
  expect((await POST(delivery(500))).status).toBe(400);
  expect((await POST(delivery(501.25, "PAYMENT_FAILED_WEBHOOK"))).status).toBe(200);
  expect(db.updateMany).not.toHaveBeenCalled();
});
