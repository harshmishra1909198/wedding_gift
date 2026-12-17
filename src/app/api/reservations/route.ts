import { eventAccessError } from "@/lib/event-access";
import { NextResponse } from "next/server";
import { reserveGiftSchema, updateReservationSchema } from "@/lib/validation";
import { reserveGiftItem, updateReservationStatusByCode } from "@/lib/reservations";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendWhatsAppTemplateNotification } from "@/lib/whatsapp";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`reserve:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many reservation requests. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = reserveGiftSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid reservation request" },
        { status: 400 }
      );
    }

    const target = await prisma.wishlistItem.findUnique({ where: { id: parsed.data.wishlistItemId }, select: { wishlist: { select: { eventId: true } } } });
    if (!target) return NextResponse.json({ error: "Gift not found" }, { status: 404 });
    const accessError = await eventAccessError(target.wishlist.eventId);
    if (accessError) return accessError;
    const result = await reserveGiftItem({
      wishlistItemId: parsed.data.wishlistItemId,
      quantity: parsed.data.quantity,
      guestName: parsed.data.guestName,
      guestEmail: parsed.data.guestEmail || undefined,
      guestPhone: parsed.data.guestPhone || undefined,
      isAnonymous: parsed.data.isAnonymous,
      personalWish: parsed.data.personalWish || undefined,
      whatsappConsent: parsed.data.whatsappConsent
    });

    if (parsed.data.whatsappConsent && parsed.data.guestPhone) {
      const item = await prisma.wishlistItem.findUnique({
        where: { id: parsed.data.wishlistItemId },
        select: { name: true }
      });
      await sendWhatsAppTemplateNotification({
        recipientPhone: parsed.data.guestPhone,
        templateName: "gift_reservation_confirmation",
        parameters: [
          parsed.data.guestName,
          item?.name ?? "Wishlist Gift",
          result.reservation.reservationCode
        ],
        consentVerified: true,
        eventId: result.eventId,
        guestId: result.guest.id
      });
    }

    return NextResponse.json({ reservation: result.reservation }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to reserve gift";
    const status = message.includes("not found")
      ? 404
      : message.includes("already") || message.includes("remaining") || message.includes("no longer")
      ? 409
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PATCH(request: Request) {
  if (!checkRateLimit(`reserve-update:${getClientIp(request)}`, 20, 60_000).allowed) return NextResponse.json({ error: "Too many attempts. Try again in a minute." }, { status: 429 });
  try {
    const body = await request.json();
    const parsed = updateReservationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload" },
        { status: 400 }
      );
    }

    const updated = await updateReservationStatusByCode(
      parsed.data.reservationCode,
      parsed.data.action,
      parsed.data.purchaseProofUrl
    );

    return NextResponse.json({ reservation: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update reservation";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
