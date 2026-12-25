import { Prisma, type WishlistItem } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export function activeContributionHold(now = new Date()): Prisma.DirectContributionWhereInput {
  return { OR: [{ status: "PENDING" }, { status: "NONE", expiresAt: { gt: now } }] };
}

export async function contributionCapacity(tx: Prisma.TransactionClient, item: WishlistItem) {
  if (item.reservedQuantity || item.purchasedQuantity || ["RECEIVED", "PURCHASED", "FULLY_FUNDED"].includes(item.status)) {
    return new Prisma.Decimal(0);
  }
  const held = await tx.directContribution.aggregate({
    where: { wishlistItemId: item.id, ...activeContributionHold() }, _sum: { amount: true }
  });
  const gateway = await tx.giftContribution.aggregate({
    where: { wishlistItemId: item.id, status: "PENDING" }, _sum: { amount: true }
  });
  return (item.targetAmount ?? item.estimatedPrice).minus(item.collectedAmount)
    .minus(held._sum.amount ?? 0).minus(gateway._sum.amount ?? 0);
}

export async function openContribution(input: {
  eventId: string; wishlistItemId?: string; guestName: string; guestPhone: string; amount: string;
}) {
  return prisma.$transaction(async tx => {
    if (input.wishlistItemId) {
      const [item] = await tx.$queryRaw<WishlistItem[]>`SELECT * FROM WishlistItem WHERE id = ${input.wishlistItemId} FOR UPDATE`;
      if (!item || !await tx.wishlist.count({ where: { id: item.wishlistId, eventId: input.eventId } })) throw new Error("Gift not found.");
      const remaining = await contributionCapacity(tx, item);
      if (remaining.lt(input.amount)) throw new Error(`Available to contribute now: ₹${Prisma.Decimal.max(remaining, 0)}. Some payments may be awaiting confirmation.`);
    }
    const event = await tx.event.findUniqueOrThrow({ where: { id: input.eventId } });
    if (!event.upiId || !event.upiName) throw new Error("The couple has not enabled UPI payments.");
    return tx.directContribution.create({ data: {
      ...input, upiId: event.upiId, recipient: event.upiName, expiresAt: new Date(Date.now() + 30 * 60_000)
    } });
  });
}

export async function reportContribution(eventId: string, id: string, reference: string) {
  return prisma.$transaction(async tx => {
    const found = await tx.directContribution.findFirstOrThrow({ where: { id, eventId }, select: { wishlistItemId: true } });
    if (found.wishlistItemId) await tx.$queryRaw`SELECT id FROM WishlistItem WHERE id = ${found.wishlistItemId} FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM Event WHERE id = ${eventId} FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM DirectContribution WHERE id = ${id} FOR UPDATE`;
    const payment = await tx.directContribution.findFirstOrThrow({ where: { id, eventId } });
    if (["PENDING", "CONFIRMED"].includes(payment.status) && payment.reference === reference) return payment;
    if (payment.status !== "NONE" || payment.expiresAt <= new Date()) throw new Error("This request is closed. If you already paid, share the UTR with the couple.");
    if (await tx.giftReservation.count({ where: { eventId, paymentReference: reference } })) throw new Error("This UTR has already been submitted.");
    return tx.directContribution.update({ where: { id }, data: { reference, status: "PENDING" } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}

export async function reviewContribution(eventId: string, id: string, action: "CONFIRM" | "REJECT", actorUserId: string) {
  await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM DirectContribution WHERE id = ${id} AND eventId = ${eventId} FOR UPDATE`;
    const payment = await tx.directContribution.findFirstOrThrow({ where: { id, eventId } });
    const status = action === "CONFIRM" ? "CONFIRMED" : "REJECTED";
    if (payment.status === status) return;
    if (payment.status !== "PENDING") throw new Error("This payment is not awaiting review.");
    if (action === "CONFIRM" && payment.wishlistItemId) {
      const [item] = await tx.$queryRaw<WishlistItem[]>`SELECT * FROM WishlistItem WHERE id = ${payment.wishlistItemId} FOR UPDATE`;
      const collectedAmount = item.collectedAmount.plus(payment.amount);
      const targetAmount = item.targetAmount ?? item.estimatedPrice;
      if (collectedAmount.gt(targetAmount)) throw new Error("Contribution exceeds the gift balance.");
      await tx.wishlistItem.update({ where: { id: item.id }, data: {
        targetAmount, collectedAmount, status: collectedAmount.eq(targetAmount) ? "FULLY_FUNDED" : "PARTIALLY_FUNDED"
      } });
    }
    await tx.directContribution.update({ where: { id }, data: { status } });
    await tx.auditLog.create({ data: { eventId, actorUserId, entityId: id, entityType: "DirectContribution", action: "UPI_CONTRIBUTION_" + status } });
  });
}
