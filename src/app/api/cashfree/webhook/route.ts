import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cashfreeEnabled, verifyCashfreeWebhook } from "@/lib/cashfree";

export async function POST(request: Request) {
  if (!cashfreeEnabled()) return new NextResponse(null, { status: 503 });
  const raw = await request.text();
  if (!verifyCashfreeWebhook(raw, request.headers.get("x-webhook-timestamp"), request.headers.get("x-webhook-signature"))) return new NextResponse(null, { status: 401 });
  let payload: { type?: string; data?: { order?: { order_id?: string; order_amount?: number; order_currency?: string }; payment?: { cf_payment_id?: string | number; payment_status?: string; payment_amount?: number; payment_currency?: string } } };
  try { payload = JSON.parse(raw); } catch { return new NextResponse(null, { status: 400 }); }
  const order = payload?.data?.order;
  const payment = payload?.data?.payment;
  if (payload?.type !== "PAYMENT_SUCCESS_WEBHOOK") return NextResponse.json({ received: true });
  if (payment?.payment_status !== "SUCCESS" || !order?.order_id || !payment.cf_payment_id) return new NextResponse(null, { status: 400 });
  const contribution = await prisma.cashfreeContribution.findUnique({ where: { orderId: order.order_id } });
  if (!contribution) return new NextResponse(null, { status: 404 });
  if (order.order_currency !== "INR" || payment.payment_currency !== "INR" || Number(order.order_amount) !== Number(contribution.amount) || Number(payment.payment_amount) !== Number(contribution.amount)) return new NextResponse(null, { status: 400 });
  await prisma.cashfreeContribution.updateMany({ where: { id: contribution.id, status: "ACTIVE" }, data: { status: "PAID", gatewayPaymentId: String(payment.cf_payment_id ?? ""), paidAt: new Date() } });
  return NextResponse.json({ received: true });
}
