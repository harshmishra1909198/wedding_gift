import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { segmentToEventType } from "@/lib/utils";
import { canViewEvent } from "@/lib/event-access";
import { expireStaleReservations } from "@/lib/reservations";
import { getFeatureFlags } from "@/lib/feature-flags";
import { cashfreeEnabled } from "@/lib/cashfree";
export async function GET(_request: Request, { params }: { params: Promise<{ eventType: string; slug: string }> }) {
  const { eventType: segment, slug } = await params;
  const eventType = segmentToEventType(segment);
  if (!eventType) return NextResponse.json({ error: "Event not found" }, { status: 404 });
  try {
    const found = await prisma.event.findUnique({ where: { eventType_slug: { eventType, slug } }, select: { id: true } });
    if (!found) return NextResponse.json({ error: "Event not found" }, { status: 404 });
    if (!await canViewEvent(found.id)) return NextResponse.json({ error: "Enter the access code shared by your host.", eventId: found.id, locked: true }, { status: 403 });
    await expireStaleReservations(found.id);
    const event = await prisma.event.findUniqueOrThrow({ where: { id: found.id }, select: {
      id: true, title: true, eventType: true, slug: true, brideName: true, groomName: true, eventDate: true, eventTime: true, location: true, city: true, googleMapsUrl: true, coverImage: true, welcomeMessage: true,
      upiId: true, owner: { select: { privacyHideAmounts: true, privacyHideGuestNames: true } },
      invitation: true,
      wishlists: { where: { isDefault: true }, select: { items: { include: { category: true, contributions: { where: { status: "COMPLETED" }, select: { id: true, contributorName: true, isAnonymous: true, amount: true }, orderBy: { createdAt: "desc" }, take: 4 } }, orderBy: { displayOrder: "asc" } } } },
      rsvps: { select: { guestCount: true, attendanceStatus: true } },
      guestWishes: { where: { isHiddenByCouple: false }, select: { id: true, authorName: true, message: true, isAnonymous: true, thankYouMessage: true }, orderBy: { createdAt: "desc" }, take: 50 }
    } });
    const confirmedShagun = { eventId: event.id, wishlistItemId: null, status: "CONFIRMED" as const };
    const shagun = event.upiId ? await prisma.$transaction(async tx => {
      const totals = await tx.directContribution.aggregate({ where: confirmedShagun, _sum: { amount: true }, _count: true });
      const recent = await tx.directContribution.findMany({ where: confirmedShagun, orderBy: { createdAt: "desc" }, take: 4, select: { guestName: true, amount: true } });
      return {
        total: event.owner.privacyHideAmounts ? null : Number(totals._sum.amount ?? 0),
        count: totals._count,
        recent: recent.map(c => ({ name: event.owner.privacyHideGuestNames ? "A well-wisher" : c.guestName, amount: event.owner.privacyHideAmounts ? null : Number(c.amount) }))
      };
    }) : null;
    return NextResponse.json({ event: { ...event, owner: undefined, shagun, upiId: undefined, upiEnabled: Boolean(event.upiId), cashfreeEnabled: cashfreeEnabled(), invitation: event.invitation?.isPublished ? event.invitation : null, wishlists: event.wishlists.map(wishlist => ({ ...wishlist, items: wishlist.items.map(item => ({ ...item, contributions: item.contributions.map(contribution => ({ ...contribution, contributorName: contribution.isAnonymous ? "Anonymous guest" : contribution.contributorName })) })) })), guestWishes: event.guestWishes.map(w => ({ ...w, authorName: w.isAnonymous ? "A loving guest" : w.authorName })) }, groupGiftingEnabled: getFeatureFlags().groupGifting }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { console.error("Public event error", error); return NextResponse.json({ error: "The event could not be loaded. Please try again shortly." }, { status: 503 }); }
}
