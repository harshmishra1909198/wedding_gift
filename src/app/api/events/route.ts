import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { createEventWithWishlistSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";

export async function GET() {
  const authRes = await requireAuth();
  if (authRes.error || !authRes.session) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  const userId = authRes.session.user.id;
  const role = authRes.session.user.role;

  const events = await prisma.event.findMany({
    where:
      role === UserRole.SUPER_ADMIN
        ? undefined
        : {
            OR: [
              { ownerId: userId },
              { plannerId: userId },
              { members: { some: { userId } } }
            ]
          },
    include: {
      theme: true,
      wishlists: {
        include: {
          items: {
            select: {
              id: true,
              status: true,
              estimatedPrice: true,
              collectedAmount: true,
              requiredQuantity: true,
              reservedQuantity: true,
              purchasedQuantity: true
            }
          }
        }
      },
      _count: {
        select: {
          reservations: true,
          contributions: true,
          rsvps: true,
          guestWishes: true
        }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ events });
}

export async function POST(request: Request) {
  const authRes = await requireAuth();
  if (authRes.error || !authRes.session) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  try {
    const body = await request.json();
    const parsed = createEventWithWishlistSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid event payload" },
        { status: 400 }
      );
    }

    if (parsed.data.visibility === "PRIVATE" && !parsed.data.accessCode) return NextResponse.json({ error: "Private events require an access code." }, { status: 400 });
    const userId = authRes.session.user.id;
    const role = authRes.session.user.role;

    // Enforce plan maxEvents limit (unless SUPER_ADMIN)
    if (role !== UserRole.SUPER_ADMIN) {
      const activeSub = await prisma.subscription.findFirst({
        where: { userId, status: "ACTIVE" },
        include: { plan: true },
        orderBy: { createdAt: "desc" }
      });
      const maxEvents = activeSub?.plan?.maxEvents ?? 1;
      const maxItems = activeSub?.plan?.maxWishlistItems ?? 20;
      if (parsed.data.wishlistItems.length > maxItems) return NextResponse.json({ error: `Your plan allows up to ${maxItems} wishlist gifts.` }, { status: 403 });
      const existingCount = await prisma.event.count({
        where: { OR: [{ ownerId: userId }, { plannerId: userId }] }
      });
      if (existingCount >= maxEvents) {
        return NextResponse.json(
          {
            error: `Your current plan allows up to ${maxEvents} event(s). Upgrade your plan on the Pricing page to create more events.`
          },
          { status: 403 }
        );
      }
    }

    const categoryIds = [...new Set(parsed.data.wishlistItems.map(item => item.categoryId))];
    const validCategories = await prisma.productCategory.count({ where: { id: { in: categoryIds }, isActive: true } });
    if (validCategories !== categoryIds.length) return NextResponse.json({ error: "A gift category is no longer available. Please select another category." }, { status: 400 });

    const baseSlug = parsed.data.slug ? slugify(parsed.data.slug) : slugify(parsed.data.title);
    let candidateSlug = baseSlug || `event-${Date.now()}`;
    const collision = await prisma.event.findUnique({
      where: {
        eventType_slug: {
          eventType: parsed.data.eventType,
          slug: candidateSlug
        }
      }
    });
    if (collision) {
      candidateSlug = `${candidateSlug}-${Math.random().toString(36).slice(2, 6)}`;
    }

    const accessCodeHash = parsed.data.accessCode
      ? await bcrypt.hash(parsed.data.accessCode, 10)
      : null;

    const event = await prisma.$transaction(async (tx) => {
      const created = await tx.event.create({
        data: {
          ownerId: userId,
          plannerId: role === UserRole.PLANNER ? userId : null,
          eventType: parsed.data.eventType,
          title: parsed.data.title,
          slug: candidateSlug,
          brideName: parsed.data.brideName || null,
          groomName: parsed.data.groomName || null,
          eventDate: new Date(parsed.data.eventDate),
          eventTime: parsed.data.eventTime || null,
          location: parsed.data.location,
          city: parsed.data.city || null,
          googleMapsUrl: parsed.data.googleMapsUrl || null,
          coverImage: parsed.data.coverImage || null,
          couplePhoto1: parsed.data.couplePhoto1 || null,
          couplePhoto2: parsed.data.couplePhoto2 || null,
          welcomeMessage: parsed.data.welcomeMessage || null,
          themeId: parsed.data.themeId || null,
          visibility: parsed.data.visibility,
          accessCodeHash,
          whiteLabelName: parsed.data.whiteLabelName || null
        }
      });

      await tx.eventMember.create({
        data: {
          eventId: created.id,
          userId,
          role: role === UserRole.PLANNER ? "PLANNER" : "OWNER",
          canEditWishlist: true,
          canManageInvites: true
        }
      });

      await tx.wishlist.create({
        data: {
          eventId: created.id,
          title: `${created.title} Wishlist`,
          description: "Curated gift registry to celebrate together.",
          isDefault: true,
          allowGroupGifting: true,
          items: {
            create: parsed.data.wishlistItems.map((item, index) => ({
              ...item,
              imageUrl: item.imageUrl || null,
              productUrl: item.productUrl || null,
              targetAmount: item.allowGroupGifting ? item.targetAmount ?? item.estimatedPrice : null,
              displayOrder: index + 1
            }))
          }
        }
      });

      await tx.auditLog.create({
        data: {
          actorUserId: userId,
          eventId: created.id,
          action: "EVENT_CREATED",
          entityType: "Event",
          entityId: created.id,
          metadata: { eventType: created.eventType, slug: created.slug }
        }
      });

      return created;
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    console.error("Create event error:", error);
    return NextResponse.json({ error: "Failed to create event" }, { status: 500 });
  }
}
