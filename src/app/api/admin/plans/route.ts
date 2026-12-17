import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { adminPlanUpdateSchema } from "@/lib/validation";

export async function PATCH(request: Request) {
  const authRes = await requireRole([UserRole.SUPER_ADMIN]);
  if (authRes.error || !authRes.session) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  try {
    const body = await request.json();
    const parsed = adminPlanUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid plan update" }, { status: 400 });
    }

    const plan = await prisma.subscriptionPlan.update({
      where: { id: parsed.data.id },
      data: {
        priceInr: parsed.data.priceInr,
        maxEvents: parsed.data.maxEvents,
        maxWishlistItems: parsed.data.maxWishlistItems,
        isActive: parsed.data.isActive,
        features: parsed.data.features
      }
    });

    await prisma.auditLog.create({
      data: {
        actorUserId: authRes.session.user.id,
        action: "ADMIN_PLAN_UPDATED",
        entityType: "SubscriptionPlan",
        entityId: plan.id,
        metadata: { priceInr: parsed.data.priceInr, maxEvents: parsed.data.maxEvents }
      }
    });

    return NextResponse.json({ plan });
  } catch (error) {
    console.error("Admin plan update error:", error);
    return NextResponse.json({ error: "Failed to update plan" }, { status: 500 });
  }
}
