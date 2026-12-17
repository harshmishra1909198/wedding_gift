import { createHmac } from "crypto";
import { afterEach, expect, it } from "vitest";
import { cashfreeEnabled, verifyCashfreeWebhook } from "@/lib/cashfree";

const previous = { feature: process.env.FEATURE_CASHFREE, app: process.env.CASHFREE_APP_ID, secret: process.env.CASHFREE_SECRET_KEY };
afterEach(() => {
  if (previous.feature === undefined) delete process.env.FEATURE_CASHFREE; else process.env.FEATURE_CASHFREE = previous.feature;
  if (previous.app === undefined) delete process.env.CASHFREE_APP_ID; else process.env.CASHFREE_APP_ID = previous.app;
  if (previous.secret === undefined) delete process.env.CASHFREE_SECRET_KEY; else process.env.CASHFREE_SECRET_KEY = previous.secret;
});

it("keeps checkout disabled without explicit activation and credentials", () => {
  process.env.FEATURE_CASHFREE = "false";
  process.env.CASHFREE_APP_ID = "app";
  process.env.CASHFREE_SECRET_KEY = "secret";
  expect(cashfreeEnabled()).toBe(false);
  process.env.FEATURE_CASHFREE = "true";
  expect(cashfreeEnabled()).toBe(true);
  delete process.env.CASHFREE_SECRET_KEY;
  expect(cashfreeEnabled()).toBe(false);
});

it("accepts only an authentic signature over the exact raw webhook body", () => {
  process.env.CASHFREE_SECRET_KEY = "test-secret";
  const body = '{"type":"PAYMENT_SUCCESS_WEBHOOK"}';
  const timestamp = "1730000000";
  const signature = createHmac("sha256", "test-secret").update(timestamp + body).digest("base64");
  expect(verifyCashfreeWebhook(body, timestamp, signature)).toBe(true);
  expect(verifyCashfreeWebhook(body + " ", timestamp, signature)).toBe(false);
  expect(verifyCashfreeWebhook(body, timestamp, "invalid")).toBe(false);
});
