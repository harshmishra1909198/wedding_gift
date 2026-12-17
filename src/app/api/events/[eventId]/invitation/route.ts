import { eventAccessError } from "@/lib/event-access";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canManageEvent, requireAuth } from "@/lib/auth";
import { invitationUpsertSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const accessError = await eventAccessError(eventId);
  if (accessError) return accessError;
  const invitation = await prisma.invitation.findUnique({
    where: { eventId }
  });
  return NextResponse.json({ invitation: invitation?.isPublished ? invitation : null });
}

export async function PUT(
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
    const parsed = invitationUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid invitation data" },
        { status: 400 }
      );
    }

    const invitation = await prisma.invitation.upsert({
      where: { eventId },
      update: {
        templateKey: parsed.data.templateKey,
        headline: parsed.data.headline,
        subheadline: parsed.data.subheadline || null,
        storyText: parsed.data.storyText || null,
        dressCode: parsed.data.dressCode || null,
        venueName: parsed.data.venueName,
        venueAddress: parsed.data.venueAddress,
        googleMapsUrl: parsed.data.googleMapsUrl || null,
        rsvpDeadline: parsed.data.rsvpDeadline ? new Date(parsed.data.rsvpDeadline) : null,
        showOptionalWishlist: parsed.data.showOptionalWishlist,
        wishlistNote: parsed.data.wishlistNote || null,
        isPublished: parsed.data.isPublished,
        scheduleJson: parsed.data.scheduleJson
      },
      create: {
        eventId,
        templateKey: parsed.data.templateKey,
        headline: parsed.data.headline,
        subheadline: parsed.data.subheadline || null,
        storyText: parsed.data.storyText || null,
        dressCode: parsed.data.dressCode || null,
        venueName: parsed.data.venueName,
        venueAddress: parsed.data.venueAddress,
        googleMapsUrl: parsed.data.googleMapsUrl || null,
        rsvpDeadline: parsed.data.rsvpDeadline ? new Date(parsed.data.rsvpDeadline) : null,
        showOptionalWishlist: parsed.data.showOptionalWishlist,
        wishlistNote: parsed.data.wishlistNote || null,
        isPublished: parsed.data.isPublished,
        scheduleJson: parsed.data.scheduleJson
      }
    });

    return NextResponse.json({ invitation: invitation?.isPublished ? invitation : null });
  } catch (error) {
    console.error("Invitation upsert error:", error);
    return NextResponse.json({ error: "Failed to save invitation" }, { status: 500 });
  }
}
