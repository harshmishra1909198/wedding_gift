import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { verifiedRecipient, verifyRecipient } from "@/lib/cashfree-upi-verification";
import { upiIdPattern } from "@/lib/upi";

type Context = { params: Promise<{ eventId: string }> };
async function ownerAccess(context: Context) {
  const { session } = await requireAuth();
  if (!session) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { eventId } = await context.params;
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { ownerId: true } });
  if (!event || (event.ownerId !== session.user.id && session.user.role !== "SUPER_ADMIN")) {
    return NextResponse.json({ error: "Only the event owner can set the payment recipient." }, { status: 403 });
  }
  return { eventId, actorUserId: session.user.id };
}

export async function POST(request: Request, context: Context) {
  const access = await ownerAccess(context);
  if (access instanceof Response) return access;
  const input = z.object({ upiId: z.string().trim().max(120).regex(upiIdPattern), consent: z.literal(true) }).safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Enter a valid UPI ID and consent to verification." }, { status: 400 });
  if (!checkRateLimit("recipient-verify:" + access.actorUserId, 5, 600000).allowed) return NextResponse.json({ error: "Too many verification attempts. Try again later." }, { status: 429 });
  let recipient;
  try { recipient = await verifyRecipient(input.data.upiId, access.actorUserId); }
  catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Verification unavailable." }, { status: 422 }); }
  const proof = await prisma.auditLog.create({ data: { ...access, action: "UPI_RECIPIENT_CHECKED", entityType: "Event", entityId: access.eventId, metadata: recipient }, select: { id: true } });
  return NextResponse.json({ ...recipient, proofId: proof.id }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request, context: Context) {
  const access = await ownerAccess(context);
  if (access instanceof Response) return access;
  const input = z.object({ enabled: z.boolean(), proofId: z.string().min(1).optional() }).safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Invalid recipient settings." }, { status: 400 });
  let recipient = null;
  if (input.data.enabled) {
    if (!input.data.proofId) return NextResponse.json({ error: "Verify the UPI ID first." }, { status: 400 });
    const proof = await prisma.auditLog.findFirst({ where: { ...access, id: input.data.proofId, action: "UPI_RECIPIENT_CHECKED", createdAt: { gte: new Date(Date.now() - 10 * 60000) } } });
    const result = verifiedRecipient.safeParse(proof?.metadata);
    if (!result.success || result.data.environment !== "production" || process.env.CASHFREE_SECURE_ID_ENVIRONMENT !== "production") return NextResponse.json({ error: "A recent live verification is required to enable this recipient." }, { status: 409 });
    recipient = result.data;
  }
  await prisma.$transaction(async tx => {
    await tx.event.update({ where: { id: access.eventId }, data: { upiId: recipient?.upiId ?? null, upiName: recipient?.upiName ?? null } });
    await tx.auditLog.create({ data: { ...access, action: "UPI_RECIPIENT_UPDATED", entityType: "Event", entityId: access.eventId, metadata: { enabled: input.data.enabled, proofId: input.data.proofId ?? null } } });
  });
  return NextResponse.json({ saved: true });
}
