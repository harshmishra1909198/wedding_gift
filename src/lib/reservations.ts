import { activeContributionHold } from "@/lib/direct-contributions";
import { GiftStatus, Prisma, ReservationStatus, type WishlistItem } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export interface ReserveGiftInput {
  wishlistItemId: string;
  quantity: number;
  guestName: string;
  guestEmail?: string;
  guestPhone?: string;
  isAnonymous: boolean;
  personalWish?: string;
  whatsappConsent: boolean;
  expiryHours?: number;
}

export function calculateAvailableQuantity(item: {
  requiredQuantity: number;
  reservedQuantity: number;
  purchasedQuantity: number;
}): number {
  return Math.max(0, item.requiredQuantity - item.reservedQuantity - item.purchasedQuantity);
}

export function computeGiftStatusAfterReservationChange(item: {
  requiredQuantity: number;
  reservedQuantity: number;
  purchasedQuantity: number;
  allowGroupGifting: boolean;
  targetAmount: number | null;
  collectedAmount: number;
  currentStatus: GiftStatus;
}): GiftStatus {
  if (item.currentStatus === GiftStatus.RECEIVED) return GiftStatus.RECEIVED;

  if (item.purchasedQuantity >= item.requiredQuantity) {
    return GiftStatus.PURCHASED;
  }

  if (item.targetAmount && item.targetAmount > 0) {
    if (item.collectedAmount >= item.targetAmount) {
      return GiftStatus.FULLY_FUNDED;
    }
    if (item.collectedAmount > 0) {
      return GiftStatus.PARTIALLY_FUNDED;
    }
  }

  if (item.reservedQuantity + item.purchasedQuantity >= item.requiredQuantity) {
    return GiftStatus.RESERVED;
  }

  return GiftStatus.AVAILABLE;
}

async function getExpiryHours(tx: Prisma.TransactionClient, fallbackHours = 48): Promise<number> {
  const setting = await tx.platformSettings.findUnique({
    where: { key: "reservation_expiry_hours" }
  });
  const val = (setting?.valueJson as { hours?: number } | null)?.hours;
  return typeof val === "number" && val >= 1 && val <= 336 ? val : fallbackHours;
}

export async function expireStaleReservations(eventId?: string) {
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const stale = await tx.giftReservation.findMany({
      where: {
        status: ReservationStatus.ACTIVE,
        paymentStatus: { not: "PENDING" },
        expiresAt: { lt: now },
        ...(eventId ? { eventId } : {})
      }
    });

    if (stale.length === 0) return { expiredCount: 0 };

    let expiredCount = 0;

    for (const res of stale) {
      const locked = await tx.$queryRaw<WishlistItem[]>`SELECT * FROM WishlistItem WHERE id = ${res.wishlistItemId} FOR UPDATE`;
      const item = locked[0];
      if (!item) continue;
      const updatedRes = await tx.giftReservation.updateMany({
        where: { id: res.id, status: ReservationStatus.ACTIVE, paymentStatus: { not: "PENDING" } },
        data: { status: ReservationStatus.EXPIRED }
      });

      if (updatedRes.count === 0) continue;
      expiredCount++;


      const nextReserved = Math.max(0, item.reservedQuantity - res.quantity);
      const nextStatus = computeGiftStatusAfterReservationChange({
        requiredQuantity: item.requiredQuantity,
        reservedQuantity: nextReserved,
        purchasedQuantity: item.purchasedQuantity,
        allowGroupGifting: item.allowGroupGifting,
        targetAmount: item.targetAmount ? Number(item.targetAmount) : null,
        collectedAmount: Number(item.collectedAmount),
        currentStatus: item.status
      });

      await tx.wishlistItem.update({
        where: { id: item.id },
        data: {
          reservedQuantity: nextReserved,
          status: nextStatus
        }
      });
    }

    return { expiredCount };
  });
}

export async function reserveGiftItem(input: ReserveGiftInput) {
  // First release any expired reservations on the system
  await expireStaleReservations();

  return prisma.$transaction(async (tx) => {
    // Lock row inside transaction using FOR UPDATE via raw query or atomic conditional check
    const items = await tx.$queryRaw<
      Array<{
        id: string;
        wishlistId: string;
        requiredQuantity: number;
        reservedQuantity: number;
        purchasedQuantity: number;
        status: GiftStatus;
        allowGroupGifting: boolean;
        targetAmount: Prisma.Decimal | null;
        collectedAmount: Prisma.Decimal;
        estimatedPrice: Prisma.Decimal;
      }>
    >`SELECT id, wishlistId, requiredQuantity, reservedQuantity, purchasedQuantity, status, allowGroupGifting, targetAmount, collectedAmount, estimatedPrice FROM WishlistItem WHERE id = ${input.wishlistItemId} FOR UPDATE`;

    const item = items[0];
    if (!item) {
      throw new Error("Wishlist item not found");
    }

    const wishlist = await tx.wishlist.findUnique({
      where: { id: item.wishlistId },
      select: { eventId: true }
    });
    if (!wishlist) {
      throw new Error("Wishlist not found");
    }

    if (item.status === GiftStatus.PURCHASED || item.status === GiftStatus.RECEIVED || item.status === GiftStatus.FULLY_FUNDED || Number(item.collectedAmount) > 0) {
      throw new Error("This gift is no longer available for reservation");
    }

    if (await tx.directContribution.count({ where: { wishlistItemId: input.wishlistItemId, ...activeContributionHold() } })) throw new Error("A guest contribution is in progress for this gift.");
    const availableQty = calculateAvailableQuantity(item);
    if (availableQty < input.quantity) {
      throw new Error(
        availableQty === 0
          ? "This gift has already been reserved by another guest"
          : `Only ${availableQty} unit(s) remaining for reservation`
      );
    }

    const expiryHours = input.expiryHours ?? (await getExpiryHours(tx));
    const expiresAt = new Date(Date.now() + expiryHours * 60 * 60 * 1000);

    // Find or create Guest record
    let guest = await tx.guest.findFirst({
      where: {
        eventId: wishlist.eventId,
        OR: [
          ...(input.guestEmail ? [{ email: input.guestEmail }] : []),
          ...(input.guestPhone ? [{ phone: input.guestPhone }] : [])
        ]
      }
    });

    if (!guest) {
      guest = await tx.guest.create({
        data: {
          eventId: wishlist.eventId,
          name: input.guestName,
          email: input.guestEmail || null,
          phone: input.guestPhone || null,
          whatsappConsent: input.whatsappConsent,
          whatsappConsentAt: input.whatsappConsent ? new Date() : null
        }
      });
    }

    const reservationCode = `GS-${crypto.randomBytes(16).toString("hex").toUpperCase()}`;

    const reservation = await tx.giftReservation.create({
      data: {
        wishlistItemId: item.id,
        eventId: wishlist.eventId,
        guestId: guest.id,
        reservationCode,
        quantity: input.quantity,
        paymentAmount: new Prisma.Decimal(item.estimatedPrice).mul(input.quantity),
        guestName: input.guestName,
        guestEmail: input.guestEmail || null,
        guestPhone: input.guestPhone || null,
        isAnonymous: input.isAnonymous,
        status: ReservationStatus.ACTIVE,
        expiresAt,
        personalWish: input.personalWish || null
      }
    });

    const nextReserved = item.reservedQuantity + input.quantity;
    const nextStatus = computeGiftStatusAfterReservationChange({
      requiredQuantity: item.requiredQuantity,
      reservedQuantity: nextReserved,
      purchasedQuantity: item.purchasedQuantity,
      allowGroupGifting: item.allowGroupGifting,
      targetAmount: item.targetAmount ? Number(item.targetAmount) : null,
      collectedAmount: Number(item.collectedAmount),
      currentStatus: item.status
    });

    await tx.wishlistItem.update({
      where: { id: item.id },
      data: {
        reservedQuantity: nextReserved,
        status: nextStatus
      }
    });

    if (input.personalWish?.trim()) {
      await tx.guestWish.create({
        data: {
          eventId: wishlist.eventId,
          guestId: guest.id,
          authorName: input.guestName,
          message: input.personalWish.trim(),
          isAnonymous: input.isAnonymous
        }
      });
    }

    await tx.auditLog.create({
      data: {
        eventId: wishlist.eventId,
        action: "GIFT_RESERVED",
        entityType: "GiftReservation",
        entityId: reservation.id,
        metadata: {
          wishlistItemId: item.id,
          quantity: input.quantity,
          reservationCode
        }
      }
    });

    return { reservation, guest, eventId: wishlist.eventId };
  });
}

export async function updateReservationStatusByCode(
  reservationCode: string,
  action: "MARK_PURCHASED" | "CANCEL",
  purchaseProofUrl?: string | null
) {
  await expireStaleReservations();
  const reference = await prisma.giftReservation.findUnique({ where: { reservationCode }, select: { wishlistItemId: true } });
  if (!reference) throw new Error("Reservation not found");
  return prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<WishlistItem[]>`SELECT * FROM WishlistItem WHERE id = ${reference.wishlistItemId} FOR UPDATE`;
    const item = locked[0];
    const reservation = await tx.giftReservation.findUnique({ where: { reservationCode } });
    if (!reservation) {
      throw new Error("Reservation not found");
    }
    if (reservation.paymentStatus === "PENDING") throw new Error("Your payment is awaiting host verification. Contact the host to make changes.");
    if (reservation.expiresAt.getTime() <= Date.now()) throw new Error("Reservation has expired");
    if (reservation.status !== ReservationStatus.ACTIVE) {
      throw new Error(`Reservation is already ${reservation.status.toLowerCase()}`);
    }


    if (!item) {
      throw new Error("Wishlist item not found");
    }

    if (action === "MARK_PURCHASED") {
      const updated = await tx.giftReservation.update({
        where: { id: reservation.id },
        data: {
          status: ReservationStatus.PURCHASED,
          confirmedAt: new Date(),
          purchaseProofUrl: purchaseProofUrl || null
        }
      });

      const nextReserved = Math.max(0, item.reservedQuantity - reservation.quantity);
      const nextPurchased = item.purchasedQuantity + reservation.quantity;
      const nextStatus = computeGiftStatusAfterReservationChange({
        requiredQuantity: item.requiredQuantity,
        reservedQuantity: nextReserved,
        purchasedQuantity: nextPurchased,
        allowGroupGifting: item.allowGroupGifting,
        targetAmount: item.targetAmount ? Number(item.targetAmount) : null,
        collectedAmount: Number(item.collectedAmount),
        currentStatus: item.status
      });

      await tx.wishlistItem.update({
        where: { id: item.id },
        data: {
          reservedQuantity: nextReserved,
          purchasedQuantity: nextPurchased,
          status: nextStatus
        }
      });

      return updated;
    } else {
      const updated = await tx.giftReservation.update({
        where: { id: reservation.id },
        data: {
          status: ReservationStatus.CANCELLED
        }
      });

      const nextReserved = Math.max(0, item.reservedQuantity - reservation.quantity);
      const nextStatus = computeGiftStatusAfterReservationChange({
        requiredQuantity: item.requiredQuantity,
        reservedQuantity: nextReserved,
        purchasedQuantity: item.purchasedQuantity,
        allowGroupGifting: item.allowGroupGifting,
        targetAmount: item.targetAmount ? Number(item.targetAmount) : null,
        collectedAmount: Number(item.collectedAmount),
        currentStatus: item.status
      });

      await tx.wishlistItem.update({
        where: { id: item.id },
        data: {
          reservedQuantity: nextReserved,
          status: nextStatus
        }
      });

      return updated;
    }
  });
}
