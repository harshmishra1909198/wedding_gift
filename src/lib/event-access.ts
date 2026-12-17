import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { requireAuth, canManageEvent } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export function eventAccessToken(eventId: string, hash: string, expires: number) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is required");
  return `${expires}.${createHmac("sha256", secret).update(`${eventId}:${hash}:${expires}`).digest("hex")}`;
}
export async function canViewEvent(eventId: string): Promise<boolean> {
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { visibility: true, accessCodeHash: true } });
  if (!event) return false;
  if (event.visibility === "PUBLIC" || event.visibility === "UNLISTED") return true;
  const { session } = await requireAuth();
  if (session?.user && await canManageEvent(session.user.id, session.user.role, eventId)) return true;
  const token = (await cookies()).get(`event-access-${eventId}`)?.value;
  if (!token || !event.accessCodeHash) return false;
  const expires = Number(token.split(".")[0]);
  if (!Number.isFinite(expires) || expires < Date.now()) return false;
  const expected = eventAccessToken(eventId, event.accessCodeHash, expires);
  return token.length === expected.length && timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}
export async function eventAccessError(eventId: string) {
  return await canViewEvent(eventId) ? null : NextResponse.json({ error: "This event is private. Open its invitation and enter the access code." }, { status: 403 });
}
