import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyRecipient } from "@/lib/cashfree-upi-verification";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe("Cashfree UPI recipient verification", () => {
  it("reports the provider code for a 400 without echoing the raw response", async () => {
    vi.stubEnv("CASHFREE_SECURE_ID_ENVIRONMENT", "sandbox");
    vi.stubEnv("CASHFREE_SECURE_ID_CLIENT_ID", "test-id");
    vi.stubEnv("CASHFREE_SECURE_ID_CLIENT_SECRET", "test-secret");
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ code: "invalid_request", message: "private details" }, { status: 400 })));
    await expect(verifyRecipient("success@upi", "host")).rejects.toThrow(
      /^Cashfree verification failed \(sandbox, HTTP 400, invalid_request\)\. Verification ID: [a-f0-9-]{36}$/
    );
  });
  it.each(["VALID", "INVALID", "ACCOUNT_BLOCKED"])("handles a %s VPA response", async status => {
    vi.stubEnv("CASHFREE_SECURE_ID_ENVIRONMENT", "sandbox");
    vi.stubEnv("CASHFREE_SECURE_ID_CLIENT_ID", "test-id");
    vi.stubEnv("CASHFREE_SECURE_ID_CLIENT_SECRET", "test-secret");
    vi.stubGlobal("fetch", vi.fn(async (url, init) => {
      expect(url).toBe("https://sandbox.cashfree.com/verification/upi/penny-drop");
      const body = JSON.parse(init.body);
      expect(body.user_consent.obtained).toBe(true);
      return Response.json({ status, verification_id: body.verification_id, vpa: body.vpa, name_at_bank: "Test Host" });
    }));
    const result = verifyRecipient("success@upi", "host");
    if (status === "VALID") await expect(result).resolves.toEqual({ upiId: "success@upi", upiName: "Test Host", environment: "sandbox" });
    else await expect(result).rejects.toThrow("could not verify");
  });
});
