import { NextResponse } from "next/server";
import { verifyPaymentSchema } from "@/lib/validation";
import { finalizeCapturedPayment, verifyRazorpayCheckoutSignature } from "@/lib/payments";
import { getFeatureFlags } from "@/lib/feature-flags";

export async function POST(request: Request) {
  const flags = getFeatureFlags();
  if (!flags.razorpay) {
    return NextResponse.json({ error: "Razorpay gateway is disabled" }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = verifyPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payment verification payload" }, { status: 400 });
    }

    const isValid = verifyRazorpayCheckoutSignature(
      parsed.data.razorpayOrderId,
      parsed.data.razorpayPaymentId,
      parsed.data.razorpaySignature,
      process.env.RAZORPAY_KEY_SECRET!
    );

    if (!isValid) {
      return NextResponse.json({ error: "Payment signature verification failed" }, { status: 400 });
    }

    const result = await finalizeCapturedPayment({
      gatewayOrderId: parsed.data.razorpayOrderId,
      gatewayPaymentId: parsed.data.razorpayPaymentId,
      gatewaySignature: parsed.data.razorpaySignature
    });

    return NextResponse.json({ verified: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Verification error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
