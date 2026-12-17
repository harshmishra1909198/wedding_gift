import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cashfreeRequest } from "@/lib/cashfree";

export async function GET(_request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  if (!/^gs_[a-f0-9]{32}$/.test(orderId)) return NextResponse.json({ error: "Invalid order." }, { status: 400 });
  const contribution = await prisma.cashfreeContribution.findUnique({ where: { orderId }, select: { amount: true, status: true } });
  if (!contribution) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (contribution.status === "PAID") return NextResponse.json({ status: "PAID", amount: Number(contribution.amount) });
  try {
    const order = await cashfreeRequest(`/orders/${orderId}`);
    if (order.order_status === "PAID" && order.order_currency === "INR" && Number(order.order_amount) === Number(contribution.amount)) {
      await prisma.cashfreeContribution.updateMany({ where: { orderId, status: "ACTIVE" }, data: { status: "PAID", paidAt: new Date() } });
      return NextResponse.json({ status: "PAID", amount: Number(contribution.amount) });
    }
    return NextResponse.json({ status: order.order_status === "EXPIRED" ? "EXPIRED" : "ACTIVE", amount: Number(contribution.amount) });
  } catch { return NextResponse.json({ status: "ACTIVE", amount: Number(contribution.amount) }); }
}
