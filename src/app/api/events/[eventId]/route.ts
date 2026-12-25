import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canManageEvent, requireAuth } from "@/lib/auth";
import { updateEventSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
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

  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      theme: true,
      invitation: true,
      wishlists: {
        include: {
          items: {
            include: { category: true },
            orderBy: { displayOrder: "asc" }
          }
        }
      },
      reservations: { orderBy: { createdAt: "desc" } },
      contributions: { orderBy: { createdAt: "desc" } },
      directContributions: { where: { status: { not: "NONE" } }, orderBy: { createdAt: "desc" }, select: { id: true, guestName: true, amount: true, reference: true, status: true, upiId: true, item: { select: { name: true } } } },
      cashfreeContributions: { orderBy: { createdAt: "desc" }, take: 100 },
      guestWishes: { orderBy: { createdAt: "desc" } },
      rsvps: { orderBy: { createdAt: "desc" } }
    }
  });

  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  const viewer = await prisma.user.findUnique({ where: { id: authRes.session.user.id }, select: { privacyHideGuestNames: true, privacyHideAmounts: true } });
  return NextResponse.json({ event: { ...event, accessCodeHash: undefined,
    directContributions: event.directContributions.map(c => ({ ...c, guestName: viewer?.privacyHideGuestNames ? "Guest" : c.guestName, amount: viewer?.privacyHideAmounts ? null : c.amount })),
    guestWishes: event.guestWishes.map(w => ({ ...w, authorName: w.isAnonymous || viewer?.privacyHideGuestNames ? "Anonymous guest" : w.authorName })),
    reservations: event.reservations.map(r => ({ ...r, guestName: r.isAnonymous || viewer?.privacyHideGuestNames ? "Anonymous guest" : r.guestName, guestEmail: undefined, guestPhone: undefined })),
    rsvps: event.rsvps.map(r => ({ ...r, guestName: viewer?.privacyHideGuestNames ? "Guest" : r.guestName, guestEmail: undefined, guestPhone: undefined })),
    contributions: event.contributions.map(c => ({ ...c, contributorName: c.isAnonymous || viewer?.privacyHideGuestNames ? "Anonymous guest" : c.contributorName, contributorEmail: undefined, contributorPhone: undefined, ...(viewer?.privacyHideAmounts ? { amount: null } : {}) })),
    cashfreeContributions: event.cashfreeContributions.map(c => ({ ...c, guestName: viewer?.privacyHideGuestNames ? "Guest" : c.guestName, guestPhone: undefined, ...(viewer?.privacyHideAmounts ? { amount: null } : {}) }))
  } });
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
    const parsed = updateEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid event update" },
        { status: 400 }
      );
    }

    const current = await prisma.event.findUnique({ where: { id: eventId } });
    if (!current) return NextResponse.json({ error: "Event not found" }, { status: 404 });
    if (parsed.data.visibility === "PRIVATE" && !parsed.data.accessCode && !current.accessCodeHash) return NextResponse.json({ error: "Set an access code before making this event private." }, { status: 400 });
    const accessCodeHash = parsed.data.accessCode ? await bcrypt.hash(parsed.data.accessCode, 10) : undefined;
    const event = await prisma.event.update({
      where: { id: eventId },
      data: {
        ...(accessCodeHash ? { accessCodeHash } : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.brideName !== undefined ? { brideName: parsed.data.brideName } : {}),
        ...(parsed.data.groomName !== undefined ? { groomName: parsed.data.groomName } : {}),
        ...(parsed.data.eventDate !== undefined ? { eventDate: new Date(parsed.data.eventDate) } : {}),
        ...(parsed.data.eventTime !== undefined ? { eventTime: parsed.data.eventTime } : {}),
        ...(parsed.data.location !== undefined ? { location: parsed.data.location } : {}),
        ...(parsed.data.city !== undefined ? { city: parsed.data.city } : {}),
        ...(parsed.data.googleMapsUrl !== undefined
          ? { googleMapsUrl: parsed.data.googleMapsUrl || null }
          : {}),
        ...(parsed.data.coverImage !== undefined ? { coverImage: parsed.data.coverImage || null } : {}),
        ...(parsed.data.welcomeMessage !== undefined
          ? { welcomeMessage: parsed.data.welcomeMessage }
          : {}),
        ...(parsed.data.visibility !== undefined ? { visibility: parsed.data.visibility } : {}),
        ...(parsed.data.whiteLabelName !== undefined
          ? { whiteLabelName: parsed.data.whiteLabelName }
          : {})
      }
    });

    return NextResponse.json({ event });
  } catch (error) {
    console.error("Update event error:", error);
    return NextResponse.json({ error: "Failed to update event" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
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

  if (await prisma.payment.count({ where: { eventId } }) || await prisma.giftReservation.count({ where: { eventId, paymentStatus: { not: "NONE" } } })) return NextResponse.json({ error: "Events with payment history cannot be deleted." }, { status: 409 });
  await prisma.event.delete({ where: { id: eventId } });
  return NextResponse.json({ deleted: true });
}
