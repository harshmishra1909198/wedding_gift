import { z } from "zod";
export const upiIdPattern = /^[a-zA-Z0-9._-]{2,100}@[a-zA-Z0-9.-]{2,30}$/;
export const upiSettingsSchema = z.object({
  enabled: z.boolean(),
  upiId: z.string().trim().max(120).default(""),
  upiName: z.string().trim().max(120).default("")
}).superRefine((data, ctx) => {
  if (data.enabled && !upiIdPattern.test(data.upiId)) ctx.addIssue({ code: "custom", message: "Enter a valid UPI ID, for example name@bank.", path: ["upiId"] });
  if (data.enabled && data.upiName.length < 2) ctx.addIssue({ code: "custom", message: "Enter the account holder’s name.", path: ["upiName"] });
});
export const reservationPaymentSchema = z.object({ reservationCode: z.string().regex(/^GS-[A-F0-9]{32}$/, "Enter your private reservation code."), action: z.enum(["DETAILS", "REPORT"]), reference: z.string().trim().regex(/^[0-9]{12}$/, "Enter the 12-digit UPI transaction reference (UTR).").optional() });
export function upiPaymentUrl(upiId: string, name: string, amount: number, reference: string) {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Invalid payment amount");
  return `upi://pay?${new URLSearchParams({ pa: upiId, pn: name, am: amount.toFixed(2), cu: "INR", tn: `Gift ${reference}` })}`;
}
