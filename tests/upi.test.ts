import { describe, it, expect } from "vitest";
import { upiPaymentUrl, upiSettingsSchema, reservationPaymentSchema } from "@/lib/upi";
describe("UPI payment inputs", () => {
 it("encodes recipient and exact INR amount without injecting parameters", () => {
  const url = new URL(upiPaymentUrl("host@upi", "A & B", 125.5, "test"));
  expect(url.searchParams.get("pn")).toBe("A & B");
  expect(url.searchParams.get("am")).toBe("125.50");
  expect(url.searchParams.get("pa")).toBe("host@upi");
  expect(url.searchParams.get("cu")).toBe("INR");
 });
 it("rejects invalid amounts", () => { for (const amount of [0, -1, NaN, Infinity]) expect(() => upiPaymentUrl("host@upi", "Host", amount, "test")).toThrow(); });
 it("requires valid recipient details only when enabled", () => {
  expect(upiSettingsSchema.safeParse({ enabled: true, upiId: "invalid", upiName: "Host" }).success).toBe(false);
  expect(upiSettingsSchema.safeParse({ enabled: true, upiId: "host@upi", upiName: "Host" }).success).toBe(true);
  expect(upiSettingsSchema.safeParse({ enabled: false }).success).toBe(true);
 });
 it("rejects malformed reservation codes and references", () => {
  expect(reservationPaymentSchema.safeParse({ action: "DETAILS", reservationCode: "guess" }).success).toBe(false);
  expect(reservationPaymentSchema.safeParse({ action: "REPORT", reservationCode: `GS-${"A".repeat(32)}`, reference: "invalid" }).success).toBe(false);
 });
});
