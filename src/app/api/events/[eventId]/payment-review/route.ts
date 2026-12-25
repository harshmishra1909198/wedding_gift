import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { reviewReservationPayment } from "@/lib/reservation-payments";
import { reviewContribution } from "@/lib/direct-contributions";
export async function PATCH(request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const auth = await requireAuth();
  if (!auth.session) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || (event.ownerId !== auth.session.user.id && auth.session.user.role !== "SUPER_ADMIN")) return NextResponse.json({ error: "Only the event owner can verify payments." }, { status: 403 });
  const parsed = z.object({ reservationId: z.string().min(1).optional(), contributionId: z.string().uuid().optional(), action: z.enum(["CONFIRM", "REJECT"]) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success || Boolean(parsed.data.reservationId) === Boolean(parsed.data.contributionId)) return NextResponse.json({ error: "Invalid review request." }, { status: 400 });
  try { if (parsed.data.contributionId) await reviewContribution(eventId, parsed.data.contributionId, parsed.data.action, auth.session.user.id);
    else await reviewReservationPayment(eventId, parsed.data.reservationId!, parsed.data.action, auth.session.user.id); return NextResponse.json({ saved: true }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to review payment." }, { status: 409 }); }
}
