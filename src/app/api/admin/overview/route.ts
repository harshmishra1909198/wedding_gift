import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const authRes = await requireRole([UserRole.SUPER_ADMIN]);
  if (authRes.error || !authRes.session) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  const [
    users,
    events,
    categories,
    plans,
    payments,
    affiliateLinks,
    settings,
    auditLogs,
    counts
  ] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        businessName: true,
        isActive: true,
        createdAt: true
      },
      orderBy: { createdAt: "desc" },
      take: 50
    }),
    prisma.event.findMany({
      include: {
        owner: { select: { name: true, email: true } },
        _count: { select: { reservations: true, contributions: true, rsvps: true } }
      },
      orderBy: { createdAt: "desc" },
      take: 50
    }),
    prisma.productCategory.findMany({ orderBy: { displayOrder: "asc" } }),
    prisma.subscriptionPlan.findMany({ orderBy: { displayOrder: "asc" } }),
    prisma.payment.findMany({
      include: { refunds: true },
      orderBy: { createdAt: "desc" },
      take: 50
    }),
    prisma.affiliateLink.findMany({ orderBy: { storeName: "asc" } }),
    prisma.platformSettings.findMany({ orderBy: { key: "asc" } }),
    prisma.auditLog.findMany({
      include: { actor: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 40
    }),
    Promise.all([
      prisma.user.count(),
      prisma.event.count(),
      prisma.wishlistItem.count(),
      prisma.giftReservation.count(),
      prisma.giftContribution.count()
    ])
  ]);

  return NextResponse.json({
    users,
    events,
    categories,
    plans,
    payments,
    affiliateLinks,
    settings,
    auditLogs,
    analytics: {
      totalUsers: counts[0],
      totalEvents: counts[1],
      totalWishlistItems: counts[2],
      totalReservations: counts[3],
      totalContributions: counts[4]
    }
  });
}
