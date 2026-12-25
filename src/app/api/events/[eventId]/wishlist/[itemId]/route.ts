import { activeContributionHold } from "@/lib/direct-contributions";
import { computeGiftStatusAfterReservationChange } from "@/lib/reservations";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canManageEvent, requireAuth } from "@/lib/auth";
import { updateWishlistItemSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ eventId: string; itemId: string }> }
) {
  const { eventId, itemId } = await params;
  const authRes = await requireAuth();
  if (authRes.error || !authRes.session) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  const allowed = await canManageEvent(authRes.session.user.id, authRes.session.user.role, eventId);
  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = updateWishlistItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid item update" },
        { status: 400 }
      );
    }

    return await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM WishlistItem WHERE id = ${itemId} FOR UPDATE`;
    const existing = await tx.wishlistItem.findFirst({
      where: { id: itemId, wishlist: { eventId } }
    });
    if (!existing) {
      return NextResponse.json({ error: "Wishlist item not found" }, { status: 404 });
    }

    if (parsed.data.requiredQuantity !== undefined && ["PURCHASED", "RECEIVED", "FULLY_FUNDED"].includes(existing.status) && parsed.data.requiredQuantity !== existing.requiredQuantity) return NextResponse.json({ error: "Quantity cannot change after a gift is completed." }, { status: 409 });
    if ((parsed.data.estimatedPrice !== undefined || parsed.data.targetAmount !== undefined) && await tx.directContribution.count({ where: { wishlistItemId: itemId, ...activeContributionHold() } })) return NextResponse.json({ error: "Gift pricing cannot change while payments are in progress." }, { status: 409 });
    if (Number(existing.collectedAmount) > 0 && (parsed.data.estimatedPrice !== undefined || parsed.data.targetAmount !== undefined || parsed.data.allowGroupGifting === false)) return NextResponse.json({ error: "Funded gift pricing cannot be edited." }, { status: 409 });
    if (parsed.data.requiredQuantity !== undefined && parsed.data.requiredQuantity < existing.reservedQuantity + existing.purchasedQuantity) return NextResponse.json({ error: "Quantity cannot be lower than reserved and purchased units." }, { status: 409 });
    if (parsed.data.status && (parsed.data.status !== "RECEIVED" || existing.purchasedQuantity < existing.requiredQuantity)) return NextResponse.json({ error: "Only fully purchased gifts can be marked received." }, { status: 409 });
    const updated = await tx.wishlistItem.update({
      where: { id: itemId },
      data: {
        status: parsed.data.status ?? computeGiftStatusAfterReservationChange({ requiredQuantity: parsed.data.requiredQuantity ?? existing.requiredQuantity, reservedQuantity: existing.reservedQuantity, purchasedQuantity: existing.purchasedQuantity, allowGroupGifting: parsed.data.allowGroupGifting ?? existing.allowGroupGifting, targetAmount: parsed.data.targetAmount ?? (existing.targetAmount ? Number(existing.targetAmount) : null), collectedAmount: Number(existing.collectedAmount), currentStatus: existing.status }),
        ...(parsed.data.categoryId !== undefined ? { categoryId: parsed.data.categoryId } : {}),
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.imageUrl !== undefined ? { imageUrl: parsed.data.imageUrl || null } : {}),
        ...(parsed.data.productUrl !== undefined ? { productUrl: parsed.data.productUrl || null } : {}),
        ...(parsed.data.estimatedPrice !== undefined ? { estimatedPrice: parsed.data.estimatedPrice } : {}),
        ...(parsed.data.requiredQuantity !== undefined ? { requiredQuantity: parsed.data.requiredQuantity } : {}),
        ...(parsed.data.priority !== undefined ? { priority: parsed.data.priority } : {}),
        ...(parsed.data.purchasePreference !== undefined
          ? { purchasePreference: parsed.data.purchasePreference }
          : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
        ...(parsed.data.allowGroupGifting !== undefined
          ? { allowGroupGifting: parsed.data.allowGroupGifting }
          : {}),
        ...(parsed.data.targetAmount !== undefined ? { targetAmount: parsed.data.targetAmount } : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {})
      },
      include: { category: true }
    });

    return NextResponse.json({ item: updated });
    });
  } catch (error) {
    console.error("Update wishlist item error:", error);
    return NextResponse.json({ error: "Failed to update item" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ eventId: string; itemId: string }> }
) {
  const { eventId, itemId } = await params;
  const authRes = await requireAuth();
  if (authRes.error || !authRes.session) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  const allowed = await canManageEvent(authRes.session.user.id, authRes.session.user.role, eventId);
  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return prisma.$transaction(async tx => {
  await tx.$queryRaw`SELECT id FROM WishlistItem WHERE id = ${itemId} FOR UPDATE`;
  const existing = await tx.wishlistItem.findFirst({
    where: { id: itemId, wishlist: { eventId } }
  });
  if (!existing) {
    return NextResponse.json({ error: "Wishlist item not found" }, { status: 404 });
  }

  if (existing.reservedQuantity > 0 || existing.purchasedQuantity > 0 || Number(existing.collectedAmount) > 0 || await tx.giftContribution.count({ where: { wishlistItemId: itemId } })) return NextResponse.json({ error: "Gifts with reservations, purchases or contributions cannot be removed." }, { status: 409 });
  if (await tx.directContribution.count({ where: { wishlistItemId: itemId, OR: [{ status: { not: "NONE" } }, { expiresAt: { gt: new Date() } }] } })) return NextResponse.json({ error: "This gift has payment activity." }, { status: 409 });
  await tx.directContribution.deleteMany({ where: { wishlistItemId: itemId, status: "NONE" } });
  await tx.wishlistItem.delete({ where: { id: itemId } });
  return NextResponse.json({ deleted: true });
  });
}
