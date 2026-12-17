import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { Prisma } from "@prisma/client";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { reservationPaymentSchema, upiPaymentUrl } from "@/lib/upi";
import { reservationPayment } from "@/lib/reservation-payments";
export async function POST(request: Request) {
  if (!checkRateLimit(`upi:${getClientIp(request)}`, 20, 60_000).allowed) return NextResponse.json({ error: "Too many attempts. Please try again shortly." }, { status: 429 });
  const parsed = reservationPaymentSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  try {
    const reservation = await reservationPayment(parsed.data.reservationCode, parsed.data.action, parsed.data.reference);
    const upiUrl = reservation.paymentUpiId && reservation.paymentUpiName && reservation.paymentAmount ? upiPaymentUrl(reservation.paymentUpiId, reservation.paymentUpiName, Number(reservation.paymentAmount), reservation.id.slice(-12)) : null;
    return NextResponse.json({ payment: {
      status: reservation.paymentStatus, amount: Number(reservation.paymentAmount), upiId: reservation.paymentUpiId, recipient: reservation.paymentUpiName,
      reference: reservation.paymentReference, upiUrl,
      qr: upiUrl ? await QRCode.toDataURL(upiUrl, { width: 320, margin: 2 }) : null,
      expiresAt: reservation.expiresAt
    } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const message = error instanceof Prisma.PrismaClientKnownRequestError ? (error.code === "P2002" ? "That transaction reference has already been submitted for this event." : "Could not update payment. Please try again.") : error instanceof Error ? error.message : "Could not update payment.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
