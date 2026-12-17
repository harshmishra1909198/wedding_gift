import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { upiSettingsSchema } from "@/lib/upi";
export async function PATCH(request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const auth = await requireAuth();
  if (!auth.session) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || (event.ownerId !== auth.session.user.id && auth.session.user.role !== "SUPER_ADMIN")) return NextResponse.json({ error: "Only the event owner can set the payment recipient." }, { status: 403 });
  const parsed = upiSettingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  await prisma.$transaction(async tx => {
    await tx.event.update({ where: { id: eventId }, data: { upiId: parsed.data.enabled ? parsed.data.upiId : null, upiName: parsed.data.enabled ? parsed.data.upiName : null } });
    await tx.auditLog.create({ data: { eventId, actorUserId: auth.session.user.id, action: "UPI_RECIPIENT_UPDATED", entityType: "Event", entityId: eventId, metadata: { enabled: parsed.data.enabled } } });
  });
  return NextResponse.json({ saved: true });
}
