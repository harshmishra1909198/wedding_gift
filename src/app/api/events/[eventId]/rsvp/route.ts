import { eventAccessError } from "@/lib/event-access";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canManageEvent, requireAuth } from "@/lib/auth";
import { rsvpCreateSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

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

  const rsvps = await prisma.rSVP.findMany({
    where: { eventId },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ rsvps });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const accessError = await eventAccessError(eventId);
  if (accessError) return accessError;
  const ip = getClientIp(request);
  const rl = checkRateLimit(`rsvp:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many RSVP submissions. Try again soon." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = rsvpCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid RSVP data" },
        { status: 400 }
      );
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: { invitation: true }
    });
    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    if (event.invitation?.rsvpDeadline && event.invitation.rsvpDeadline.getTime() + 86400000 < Date.now()) {
      return NextResponse.json({ error: "The RSVP deadline has passed. Please contact your host." }, { status: 400 });
    }
    let invitationId = event.invitation?.id;
    if (!invitationId) {
      const inv = await prisma.invitation.create({
        data: {
          eventId: event.id,
          headline: event.title,
          venueName: event.location,
          venueAddress: event.location,
          scheduleJson: [
            {
              name: event.title,
              date: new Date(event.eventDate).toDateString(),
              time: event.eventTime || "07:00 PM",
              venue: event.location
            }
          ]
        }
      });
      invitationId = inv.id;
    }

    const rsvp = await prisma.$transaction(async (tx) => {
      const guest = await tx.guest.create({
        data: {
          eventId: event.id,
          name: parsed.data.guestName,
          email: parsed.data.guestEmail || null,
          phone: parsed.data.guestPhone || null
        }
      });

      const createdRsvp = await tx.rSVP.create({
        data: {
          invitationId,
          eventId: event.id,
          guestId: guest.id,
          guestName: parsed.data.guestName,
          guestEmail: parsed.data.guestEmail || null,
          guestPhone: parsed.data.guestPhone || null,
          attendanceStatus: parsed.data.attendanceStatus,
          guestCount: parsed.data.guestCount,
          attendingFunctions: parsed.data.attendingFunctions,
          dietaryNotes: parsed.data.dietaryNotes || null,
          message: parsed.data.message || null
        }
      });

      if (parsed.data.message?.trim()) {
        await tx.guestWish.create({
          data: {
            eventId: event.id,
            guestId: guest.id,
            authorName: parsed.data.guestName,
            message: parsed.data.message.trim()
          }
        });
      }

      return createdRsvp;
    });

    return NextResponse.json({ rsvp }, { status: 201 });
  } catch (error) {
    console.error("RSVP create error:", error);
    return NextResponse.json({ error: "Failed to submit RSVP" }, { status: 500 });
  }
}
