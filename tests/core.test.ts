import { describe, it, expect, beforeEach } from "vitest";
import { createEventSchema, createWishlistItemSchema, reserveGiftSchema, registerSchema, rsvpCreateSchema } from "@/lib/validation";
import { calculateAvailableQuantity, computeGiftStatusAfterReservationChange } from "@/lib/reservations";
import { checkRateLimit, clearRateLimitStore } from "@/lib/rate-limit";
import { detectStoreFromUrl } from "@/lib/product-parser";
import { decorateAffiliateUrl } from "@/lib/utils";
import { verifyRazorpayCheckoutSignature } from "@/lib/payments";
import { createHmac } from "crypto";

describe("public input validation", () => {
 it("rejects privilege escalation during registration", () => { expect(registerSchema.safeParse({ name: "Test User", email: "a@b.com", password: "longpassword", role: "SUPER_ADMIN" }).success).toBe(false); });
 it("rejects invalid event dates", () => { expect(createEventSchema.safeParse({ title: "Wedding", eventDate: "not-a-date", location: "Delhi" }).success).toBe(false); });
 it("rejects executable URLs in gift cards", () => { expect(createWishlistItemSchema.safeParse({ name: "A gift", categoryId: "kitchen", estimatedPrice: 100, productUrl: "javascript:alert(1)" }).success).toBe(false); });
 it("rejects fractional and negative reservation quantities", () => { for (const quantity of [-1, 0, 1.5, 21]) expect(reserveGiftSchema.safeParse({ wishlistItemId: "gift", guestName: "Guest", quantity }).success).toBe(false); });
 it("accepts declining an RSVP without registration", () => { expect(rsvpCreateSchema.parse({ guestName: "A Guest", attendanceStatus: "DECLINED", guestCount: "1" }).attendanceStatus).toBe("DECLINED"); });
});
describe("reservation state", () => {
 const base = { requiredQuantity: 2, reservedQuantity: 0, purchasedQuantity: 0, allowGroupGifting: false, targetAmount: null, collectedAmount: 0, currentStatus: "AVAILABLE" as const };
 it("deducts both purchased and reserved units", () => { expect(calculateAvailableQuantity({ requiredQuantity: 4, reservedQuantity: 2, purchasedQuantity: 1 })).toBe(1); });
 it("never shows negative availability", () => { expect(calculateAvailableQuantity({ requiredQuantity: 1, reservedQuantity: 2, purchasedQuantity: 1 })).toBe(0); });
 it("keeps partially reserved multi-quantity gifts available", () => { expect(computeGiftStatusAfterReservationChange({ ...base, reservedQuantity: 1 })).toBe("AVAILABLE"); });
 it("marks the final unit reserved and confirmed purchases purchased", () => { expect(computeGiftStatusAfterReservationChange({ ...base, reservedQuantity: 1, purchasedQuantity: 1 })).toBe("RESERVED"); expect(computeGiftStatusAfterReservationChange({ ...base, purchasedQuantity: 2 })).toBe("PURCHASED"); });
 it("keeps received gifts terminal", () => { expect(computeGiftStatusAfterReservationChange({ ...base, currentStatus: "RECEIVED" })).toBe("RECEIVED"); });
 it("recognizes partial and complete funding", () => { expect(computeGiftStatusAfterReservationChange({ ...base, allowGroupGifting: true, targetAmount: 1000, collectedAmount: 500 })).toBe("PARTIALLY_FUNDED"); expect(computeGiftStatusAfterReservationChange({ ...base, allowGroupGifting: true, targetAmount: 1000, collectedAmount: 1000 })).toBe("FULLY_FUNDED"); });
});
describe("security boundaries", () => {
 beforeEach(clearRateLimitStore);
 it("limits attempts and releases the window", () => { expect(checkRateLimit("test", 1, 1000, 1000).allowed).toBe(true); expect(checkRateLimit("test", 1, 1000, 1500).allowed).toBe(false); expect(checkRateLimit("test", 1, 1000, 2001).allowed).toBe(true); });
 it("does not recognize lookalike store domains", () => { expect(detectStoreFromUrl("https://amazon.in.evil.example/item").storeName).not.toBe("Amazon India"); expect(detectStoreFromUrl("https://www.amazon.in/item").storeName).toBe("Amazon India"); });
 it("does not attach affiliate codes to lookalike domains", () => { expect(decorateAffiliateUrl("https://amazon.in.evil.example/item", [{ baseDomain: "amazon.in", trackingTag: "tag", affiliateCode: "abc", isActive: true }])).not.toContain("tag="); });
 it("rejects tampered payment signatures", () => { const signature = createHmac("sha256", "secret").update("order|payment").digest("hex"); expect(verifyRazorpayCheckoutSignature("order", "payment", signature, "secret")).toBe(true); expect(verifyRazorpayCheckoutSignature("other", "payment", signature, "secret")).toBe(false); });
});
