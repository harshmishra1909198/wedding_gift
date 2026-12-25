import { prisma } from "@/lib/prisma";
import { computeGiftStatusAfterReservationChange } from "@/lib/reservations";
import type { WishlistItem } from "@prisma/client";

export async function reservationPayment(code: string, action: "DETAILS" | "REPORT", reference?: string) {
  const found = await prisma.giftReservation.findUnique({ where: { reservationCode: code }, select: { wishlistItemId: true } });
  if (!found) throw new Error("Reservation not found.");
  return prisma.$transaction(async tx => {
    const [item] = await tx.$queryRaw<WishlistItem[]>`SELECT * FROM WishlistItem WHERE id = ${found.wishlistItemId} FOR UPDATE`;
    const reservation = await tx.giftReservation.findUniqueOrThrow({ where: { reservationCode: code }, include: { event: true } });
    if (!item) throw new Error("Gift not found.");
    if (reservation.paymentStatus === "CONFIRMED" || reservation.paymentStatus === "PENDING") {
      if (action === "REPORT" && reference !== reservation.paymentReference) throw new Error("Payment is already awaiting review. Please contact the host.");
      return reservation;
    }
    if (reservation.status !== "ACTIVE" || reservation.expiresAt.getTime() <= Date.now()) throw new Error("This reservation is no longer active. Please contact the host if you have already paid.");
    if ((!reservation.event.upiId || !reservation.event.upiName) && !reservation.paymentUpiId) throw new Error("The host has not enabled UPI payments. Please contact the host if you have already paid.");
    if (action === "REPORT" && (!reference || !reservation.paymentUpiId)) throw new Error("Open payment details before submitting a transaction reference.");
    const amount = reservation.paymentAmount ?? item.estimatedPrice.mul(reservation.quantity);
    if (action === "REPORT" && reference) {
      await tx.$queryRaw`SELECT id FROM Event WHERE id = ${reservation.eventId} FOR UPDATE`;
      if (await tx.directContribution.count({ where: { eventId: reservation.eventId, reference } })) throw new Error("This UTR has already been submitted.");
    }
    const updated = await tx.giftReservation.update({ where: { id: reservation.id }, data: {
      paymentAmount: amount,
      paymentUpiId: reservation.paymentUpiId || reservation.event.upiId,
      paymentUpiName: reservation.paymentUpiName || reservation.event.upiName,
      // Keep the originally displayed payee and amount stable after opening payment.
      ...(!reservation.paymentUpiId ? { expiresAt: new Date(Math.max(reservation.expiresAt.getTime(), Date.now() + 30 * 60_000)) } : {}),
      ...(action === "REPORT" ? { paymentReference: reference, paymentStatus: "PENDING", paymentClaimedAt: new Date() } : {})
    } });
    if (action === "REPORT") await tx.auditLog.create({ data: { eventId: reservation.eventId, action: "UPI_PAYMENT_REPORTED", entityType: "GiftReservation", entityId: reservation.id, metadata: { reference, amount: Number(amount) } } });
    return updated;
  });
}

export async function reviewReservationPayment(eventId: string, reservationId: string, action: "CONFIRM" | "REJECT", actorUserId: string) {
  const found = await prisma.giftReservation.findFirst({ where: { id: reservationId, eventId }, select: { wishlistItemId: true } });
  if (!found) throw new Error("Reservation not found.");
  return prisma.$transaction(async tx => {
    const [item] = await tx.$queryRaw<WishlistItem[]>`SELECT * FROM WishlistItem WHERE id = ${found.wishlistItemId} FOR UPDATE`;
    const reservation = await tx.giftReservation.findUniqueOrThrow({ where: { id: reservationId } });
    if (action === "CONFIRM" && reservation.paymentStatus === "CONFIRMED") return reservation;
    if (!item || reservation.paymentStatus !== "PENDING" || reservation.status !== "ACTIVE") throw new Error("This payment is not awaiting review.");
    const updated = await tx.giftReservation.update({ where: { id: reservationId }, data: action === "CONFIRM" ? { paymentStatus: "CONFIRMED", paymentConfirmedAt: new Date(), confirmedAt: new Date(), status: "PURCHASED" } : { paymentStatus: "REJECTED", expiresAt: new Date(Date.now() + 24 * 60 * 60_000) } });
    if (action === "CONFIRM") {
      const nextReserved = Math.max(0, item.reservedQuantity - reservation.quantity);
      const nextPurchased = item.purchasedQuantity + reservation.quantity;
      await tx.wishlistItem.update({ where: { id: item.id }, data: {
        reservedQuantity: nextReserved, purchasedQuantity: nextPurchased,
        status: computeGiftStatusAfterReservationChange({ requiredQuantity: item.requiredQuantity, reservedQuantity: nextReserved, purchasedQuantity: nextPurchased, allowGroupGifting: item.allowGroupGifting, targetAmount: item.targetAmount ? Number(item.targetAmount) : null, collectedAmount: Number(item.collectedAmount), currentStatus: item.status })
      } });
    }
    await tx.auditLog.create({ data: { eventId, actorUserId, action: action === "CONFIRM" ? "UPI_PAYMENT_HOST_CONFIRMED" : "UPI_PAYMENT_HOST_REJECTED", entityType: "GiftReservation", entityId: reservation.id, metadata: { reference: reservation.paymentReference, amount: Number(reservation.paymentAmount) } } });
    return updated;
  });
}
