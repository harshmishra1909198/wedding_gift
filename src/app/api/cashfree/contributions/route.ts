import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { eventAccessError } from "@/lib/event-access";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { cashfreeEnabled, cashfreeRequest } from "@/lib/cashfree";

const schema = z.object({
  eventId: z.string().min(1),
  guestName: z.string().trim().min(2).max(120),
  guestPhone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number."),
  amount: z.coerce.number().min(1).max(100000).refine(value => Number(value.toFixed(2)) === value, "Enter a valid rupee amount.")
});

export async function POST(request: Request) {
  if (!checkRateLimit(`cashfree:${getClientIp(request)}`, 10, 60_000).allowed) return NextResponse.json({ error: "Too many attempts. Please try again shortly." }, { status: 429 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  if (!cashfreeEnabled()) return NextResponse.json({ error: "Online contributions are not available yet." }, { status: 503 });
  const event = await prisma.event.findUnique({ where: { id: parsed.data.eventId }, select: { id: true } });
  if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  const accessError = await eventAccessError(event.id);
  if (accessError) return accessError;
  const orderId = `gs_${randomUUID().replaceAll("-", "")}`;
  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (!origin?.startsWith("https://") && process.env.CASHFREE_ENVIRONMENT === "production") return NextResponse.json({ error: "A public HTTPS app URL is required." }, { status: 503 });
  try {
    const result = await cashfreeRequest("/orders", { method: "POST", body: JSON.stringify({
      order_id: orderId,
      order_amount: parsed.data.amount,
      order_currency: "INR",
      customer_details: { customer_id: orderId, customer_name: parsed.data.guestName, customer_phone: parsed.data.guestPhone },
      order_meta: { return_url: `${origin}/payment-result?order_id={order_id}`, notify_url: `${origin}/api/cashfree/webhook` },
      order_note: "GiftSetu event contribution"
    }) });
    if (typeof result.payment_session_id !== "string") throw new Error("Cashfree did not return a payment session.");
    await prisma.cashfreeContribution.create({ data: { eventId: event.id, orderId, amount: parsed.data.amount, guestName: parsed.data.guestName, guestPhone: parsed.data.guestPhone } });
    return NextResponse.json({ orderId, paymentSessionId: result.payment_session_id, mode: process.env.CASHFREE_ENVIRONMENT === "production" ? "production" : "sandbox" });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not start payment." }, { status: 502 });
  }
}
