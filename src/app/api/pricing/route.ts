import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, canManageEvent } from "@/lib/auth";
import { z } from "zod";

export async function GET() {
  const plans = await prisma.subscriptionPlan.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: "asc" }
  });
  return NextResponse.json({ plans });
}

const activateSchema = z.object({
  planCode: z.string().min(1),
  eventId: z.string().optional()
});

export async function POST(request: Request) {
  const authRes = await requireAuth();
  if (authRes.error || !authRes.session) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  try {
    const body = await request.json();
    const parsed = activateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid plan selection" }, { status: 400 });
    }

    const plan = await prisma.subscriptionPlan.findUnique({
      where: { code: parsed.data.planCode }
    });
    if (!plan || !plan.isActive) {
      return NextResponse.json({ error: "Subscription plan not found" }, { status: 404 });
    }

    if (Number(plan.priceInr) > 0) return NextResponse.json({ error: "Paid subscriptions are not available yet. Continue with the Free plan; no charge has been made." }, { status: 503 });
    if (parsed.data.eventId && !await canManageEvent(authRes.session.user.id, authRes.session.user.role, parsed.data.eventId)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const existing = await prisma.subscription.findFirst({ where: { userId: authRes.session.user.id, status: "ACTIVE" }, include: { plan: true } });
    if (existing) return NextResponse.json({ subscription: existing });
    const subscription = await prisma.subscription.create({
      data: {
        userId: authRes.session.user.id,
        eventId: parsed.data.eventId || null,
        planId: plan.id,
        status: "ACTIVE"
      },
      include: { plan: true }
    });

    await prisma.auditLog.create({
      data: {
        actorUserId: authRes.session.user.id,
        eventId: parsed.data.eventId || null,
        action: "SUBSCRIPTION_ACTIVATED",
        entityType: "Subscription",
        entityId: subscription.id,
        metadata: { planCode: plan.code, priceInr: Number(plan.priceInr) }
      }
    });

    return NextResponse.json({ subscription }, { status: 201 });
  } catch (error) {
    console.error("Subscription activation error:", error);
    return NextResponse.json({ error: "Failed to activate subscription" }, { status: 500 });
  }
}
