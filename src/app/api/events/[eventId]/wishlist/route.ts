import { eventAccessError } from "@/lib/event-access";
import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canManageEvent, requireAuth } from "@/lib/auth";
import { createWishlistItemSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const accessError = await eventAccessError(eventId);
  if (accessError) return accessError;
  const wishlist = await prisma.wishlist.findFirst({
    where: { eventId, isDefault: true },
    include: {
      items: {
        include: { category: true },
        orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }]
      }
    }
  });

  if (!wishlist) {
    return NextResponse.json({ error: "Wishlist not found" }, { status: 404 });
  }

  return NextResponse.json({ wishlist });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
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
    const parsed = createWishlistItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid item payload" },
        { status: 400 }
      );
    }

    let wishlist = await prisma.wishlist.findFirst({
      where: { eventId, isDefault: true },
      include: { _count: { select: { items: true } } }
    });

    if (!wishlist) {
      wishlist = await prisma.wishlist.create({
        data: { eventId, title: "Gift Wishlist", isDefault: true },
        include: { _count: { select: { items: true } } }
      });
    }

    // Enforce plan maxWishlistItems limit
    if (authRes.session.user.role !== UserRole.SUPER_ADMIN) {
      const sub = await prisma.subscription.findFirst({
        where: { userId: authRes.session.user.id, status: "ACTIVE" },
        include: { plan: true },
        orderBy: { createdAt: "desc" }
      });
      const limit = sub?.plan?.maxWishlistItems ?? 20;
      if (wishlist._count.items >= limit) {
        return NextResponse.json(
          {
            error: `Your current plan allows up to ${limit} wishlist products. Upgrade to Premium or Pro for unlimited products.`
          },
          { status: 403 }
        );
      }
    }

    const item = await prisma.wishlistItem.create({
      data: {
        wishlistId: wishlist.id,
        categoryId: parsed.data.categoryId,
        name: parsed.data.name,
        description: parsed.data.description || null,
        imageUrl: parsed.data.imageUrl || null,
        productUrl: parsed.data.productUrl || null,
        estimatedPrice: parsed.data.estimatedPrice,
        requiredQuantity: parsed.data.requiredQuantity,
        priority: parsed.data.priority,
        purchasePreference: parsed.data.purchasePreference,
        allowGroupGifting: parsed.data.allowGroupGifting,
        targetAmount: parsed.data.allowGroupGifting
          ? parsed.data.targetAmount ?? parsed.data.estimatedPrice
          : null,
        notes: parsed.data.notes || null,
        displayOrder: wishlist._count.items + 1
      },
      include: { category: true }
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error("Add wishlist item error:", error);
    return NextResponse.json({ error: "Failed to add wishlist item" }, { status: 500 });
  }
}
