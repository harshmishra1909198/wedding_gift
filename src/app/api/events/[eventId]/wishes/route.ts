import { eventAccessError } from "@/lib/event-access";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canManageEvent, requireAuth } from "@/lib/auth";
import { guestWishCreateSchema, thankYouSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendWhatsAppTemplateNotification } from "@/lib/whatsapp";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const accessError = await eventAccessError(eventId);
  if (accessError) return accessError;
  const wishes = await prisma.guestWish.findMany({
    where: { eventId, isHiddenByCouple: false },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json({ wishes: wishes.map(w => ({ id: w.id, authorName: w.isAnonymous ? "A loving guest" : w.authorName, message: w.message, thankYouMessage: w.thankYouMessage })) });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const accessError = await eventAccessError(eventId);
  if (accessError) return accessError;
  const ip = getClientIp(request);
  const rl = checkRateLimit(`wishes:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many messages submitted. Please wait." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = guestWishCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid wish" },
        { status: 400 }
      );
    }

    const wish = await prisma.guestWish.create({
      data: {
        eventId,
        authorName: parsed.data.authorName,
        message: parsed.data.message,
        isAnonymous: parsed.data.isAnonymous
      }
    });

    return NextResponse.json({ wish }, { status: 201 });
  } catch (error) {
    console.error("Guest wish error:", error);
    return NextResponse.json({ error: "Failed to post wish" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const authRes = await requireAuth();
  if (authRes.error || !authRes.session) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  const allowed = await canManageEvent(authRes.session.user.id, authRes.session.user.role, eventId);
  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = thankYouSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid thank-you payload" },
        { status: 400 }
      );
    }

    const existing = await prisma.guestWish.findFirst({
      where: { id: parsed.data.wishId, eventId },
      include: { guest: true, event: true }
    });
    if (!existing) {
      return NextResponse.json({ error: "Guest wish not found" }, { status: 404 });
    }

    const updated = await prisma.guestWish.update({
      where: { id: existing.id },
      data: {
        thankYouSent: true,
        thankYouMessage: parsed.data.thankYouMessage,
        thankYouSentAt: new Date()
      }
    });

    let whatsappResult = null;
    if (parsed.data.sendViaWhatsApp) {
      const phone = parsed.data.recipientPhone || existing.guest?.phone;
      whatsappResult = await sendWhatsAppTemplateNotification({
        recipientPhone: phone,
        templateName: "couple_thank_you",
        parameters: [
          existing.isAnonymous ? "Dear Guest" : existing.authorName,
          existing.event.title,
          parsed.data.thankYouMessage
        ],
        consentVerified: Boolean(existing.guest?.whatsappConsent),
        eventId,
        guestId: existing.guestId ?? undefined,
        userId: authRes.session.user.id
      });
    }

    return NextResponse.json({ wish: updated, whatsapp: whatsappResult });
  } catch (error) {
    console.error("Thank you error:", error);
    return NextResponse.json({ error: "Failed to save thank-you message" }, { status: 500 });
  }
}
