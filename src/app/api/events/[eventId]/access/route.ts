import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { eventAccessToken } from "@/lib/event-access";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
export async function POST(request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  if (!checkRateLimit(`access:${getClientIp(request)}`, 10, 60_000).allowed) return NextResponse.json({ error: "Too many attempts. Try again in a minute." }, { status: 429 });
  try {
    const { accessCode } = await request.json();
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (typeof accessCode !== "string" || accessCode.length > 32 || !event?.accessCodeHash || !await bcrypt.compare(accessCode, event.accessCodeHash)) return NextResponse.json({ error: "Incorrect access code" }, { status: 403 });
    const response = NextResponse.json({ unlocked: true });
    response.cookies.set(`event-access-${eventId}`, eventAccessToken(eventId, event.accessCodeHash, Date.now() + 86400000), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 86400 });
    return response;
  } catch { return NextResponse.json({ error: "Could not unlock event" }, { status: 500 }); }
}
