import { NextResponse } from "next/server";
import { PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { finalizeCapturedPayment, verifyRazorpayWebhookSignature } from "@/lib/payments";

export async function POST(request: Request) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";

  if (!verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  try {
    const event = JSON.parse(rawBody);
    const eventId = request.headers.get("x-razorpay-event-id") ?? event?.payload?.payment?.entity?.id ?? undefined;
    const eventType = event?.event as string | undefined;
    const entity = event?.payload?.payment?.entity;

    if (eventType === "payment.captured" && entity?.order_id && entity?.id) {
      const result = await finalizeCapturedPayment({
        gatewayOrderId: entity.order_id,
        gatewayPaymentId: entity.id,
        webhookEventId: eventId,
        rawPayload: event
      });
      return NextResponse.json({ received: true, ...result });
    }

    if (eventType === "payment.failed" && entity?.order_id) {
      await prisma.payment.updateMany({
        where: { gatewayOrderId: entity.order_id, status: PaymentStatus.CREATED },
        data: {
          status: PaymentStatus.FAILED,
          failureReason: entity.error_description || "Payment failed",
          webhookEventId: eventId
        }
      });
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook processing error:", error);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}
