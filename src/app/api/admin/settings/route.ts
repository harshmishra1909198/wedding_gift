import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { processPaymentRefund } from "@/lib/payments";

const settingsSchema = z.object({
  action: z.enum(["UPDATE_SETTING", "TOGGLE_USER", "REFUND_PAYMENT"]),
  key: z.string().optional(),
  valueJson: z.unknown().optional(),
  userId: z.string().optional(),
  isActive: z.boolean().optional(),
  paymentId: z.string().optional(),
  refundAmount: z.coerce.number().optional(),
  refundReason: z.string().optional()
});

export async function PATCH(request: Request) {
  const authRes = await requireRole([UserRole.SUPER_ADMIN]);
  if (authRes.error || !authRes.session) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  try {
    const body = await request.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid admin action payload" }, { status: 400 });
    }

    if (parsed.data.action === "UPDATE_SETTING" && parsed.data.key) {
      const setting = await prisma.platformSettings.upsert({
        where: { key: parsed.data.key },
        update: {
          valueJson: parsed.data.valueJson as object,
          updatedById: authRes.session.user.id
        },
        create: {
          key: parsed.data.key,
          valueJson: parsed.data.valueJson as object,
          updatedById: authRes.session.user.id
        }
      });
      return NextResponse.json({ setting });
    }

    if (parsed.data.action === "TOGGLE_USER" && parsed.data.userId !== undefined) {
      const target = await prisma.user.findUnique({ where: { id: parsed.data.userId }, select: { role: true } });
      if (target?.role === "SUPER_ADMIN" || parsed.data.userId === authRes.session.user.id) return NextResponse.json({ error: "Administrator accounts cannot be disabled here." }, { status: 400 });
      const user = await prisma.user.update({
        where: { id: parsed.data.userId },
        data: { isActive: Boolean(parsed.data.isActive) },
        select: { id: true, isActive: true }
      });
      return NextResponse.json({ user });
    }

    if (
      parsed.data.action === "REFUND_PAYMENT" &&
      parsed.data.paymentId &&
      parsed.data.refundAmount
    ) {
      const refund = await processPaymentRefund({
        paymentId: parsed.data.paymentId,
        amount: parsed.data.refundAmount,
        reason: parsed.data.refundReason || "Admin initiated refund",
        initiatedById: authRes.session.user.id
      });
      return NextResponse.json({ refund });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Admin action failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
