import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";
import { openContribution, reviewContribution } from "@/lib/direct-contributions";

const tx = vi.hoisted(() => ({
  $queryRaw: vi.fn(),
  wishlist: { count: vi.fn() },
  event: { findUniqueOrThrow: vi.fn() },
  directContribution: { aggregate: vi.fn(), create: vi.fn(), update: vi.fn(), findFirstOrThrow: vi.fn() },
  giftContribution: { aggregate: vi.fn() },
  wishlistItem: { update: vi.fn() },
  auditLog: { create: vi.fn() }
}));
vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: (run: (client: typeof tx) => unknown) => run(tx) } }));
const guest = { guestName: "Guest", guestPhone: "9876543210", eventId: "event", amount: "501" };
const item = { id: "mixer", estimatedPrice: new Prisma.Decimal(1000), collectedAmount: new Prisma.Decimal(250) };

describe("direct contributions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    tx.event.findUniqueOrThrow.mockResolvedValue({ upiId: "couple@bank", upiName: "Couple" });
  });
  it("opens standalone shagun with the couple's recipient details", async () => {
    await openContribution(guest);
    expect(tx.directContribution.create).toHaveBeenCalledWith({ data: expect.objectContaining({ ...guest, upiId: "couple@bank", recipient: "Couple" }) });
    expect(tx.wishlistItem.update).not.toHaveBeenCalled();
  });
  it("deducts outstanding holds before issuing another gift QR", async () => {
    tx.$queryRaw.mockResolvedValue([item]);
    tx.wishlist.count.mockResolvedValue(1);
    tx.directContribution.aggregate.mockResolvedValue({ _sum: { amount: 250 } });
    tx.giftContribution.aggregate.mockResolvedValue({ _sum: { amount: null } });
    await expect(openContribution({ ...guest, wishlistItemId: "mixer" })).rejects.toThrow("₹500");
    expect(tx.directContribution.create).not.toHaveBeenCalled();
  });
  it("credits the exact balance on host confirmation", async () => {
    tx.directContribution.findFirstOrThrow.mockResolvedValue({ status: "PENDING", wishlistItemId: "mixer", amount: new Prisma.Decimal(750) });
    tx.$queryRaw.mockResolvedValue([item]);
    await reviewContribution("event", "payment", "CONFIRM", "owner");
    expect(tx.wishlistItem.update).toHaveBeenCalledWith({ where: { id: "mixer" }, data: {
      collectedAmount: new Prisma.Decimal(1000), targetAmount: item.estimatedPrice, status: "FULLY_FUNDED"
    } });
  });
  it("keeps confirmed shagun separate from gift balances", async () => {
    tx.directContribution.findFirstOrThrow.mockResolvedValue({ status: "PENDING", wishlistItemId: null });
    await reviewContribution("event", "payment", "CONFIRM", "owner");
    expect(tx.wishlistItem.update).not.toHaveBeenCalled();
    expect(tx.directContribution.update).toHaveBeenCalledWith({ where: { id: "payment" }, data: { status: "CONFIRMED" } });
  });
});
