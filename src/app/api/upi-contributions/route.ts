import QRCode from "qrcode";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { eventAccessError } from "@/lib/event-access";
import { openContribution, reportContribution } from "@/lib/direct-contributions";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { upiPaymentUrl } from "@/lib/upi";

const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("OPEN"), eventId: z.string().min(1), wishlistItemId: z.string().min(1).optional(),
    guestName: z.string().trim().min(2).max(120), guestPhone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid mobile number."),
    amount: z.string().regex(/^\d{1,7}(\.\d{1,2})?$/, "Enter a rupee amount with up to two decimal places.").refine(v => Number(v) > 0 && Number(v) <= 1000000, "Amount must be between ₹0.01 and ₹10,00,000.") }),
  z.object({ action: z.literal("REPORT"), eventId: z.string().min(1), id: z.string().uuid(), reference: z.string().regex(/^\d{12}$/, "Enter the 12-digit UTR.") })
]);
export async function POST(request: Request) {
  if (!checkRateLimit("direct-upi:" + getClientIp(request), 30, 60000).allowed) return NextResponse.json({ error: "Try again in a minute." }, { status: 429 });
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const data = parsed.data;
  const denied = await eventAccessError(data.eventId);
  if (denied) return denied;
  try {
    if (parsed.data.action === "REPORT") {
      const payment = await reportContribution(data.eventId, parsed.data.id, parsed.data.reference);
      return NextResponse.json({ status: payment.status });
    }
    const { action: _, ...details } = parsed.data;
    const payment = await openContribution(details);
    const url = upiPaymentUrl(payment.upiId, payment.recipient, Number(payment.amount), payment.id.slice(-12));
    return NextResponse.json({ id: payment.id, amount: payment.amount, recipient: payment.recipient, upiId: payment.upiId,
      expiresAt: payment.expiresAt, url, qr: await QRCode.toDataURL(url, { width: 320, margin: 2 }) });
  } catch (error) {
    const message = error instanceof Prisma.PrismaClientKnownRequestError
      ? (error.code === "P2002" ? "This UTR has already been submitted." : "Could not complete this request.")
      : error instanceof Error ? error.message : "Payment unavailable.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
