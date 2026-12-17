import { prisma } from "@/lib/prisma";
import { eventAccessError } from "@/lib/event-access";
import { NextResponse } from "next/server";
import { createContributionOrderSchema } from "@/lib/validation";
import { createGroupGiftOrder } from "@/lib/payments";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`contrib:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many payment attempts. Please wait." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = createContributionOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid contribution request" },
        { status: 400 }
      );
    }

    const target = await prisma.wishlistItem.findUnique({ where: { id: parsed.data.wishlistItemId }, select: { wishlist: { select: { eventId: true } } } });
    if (!target) return NextResponse.json({ error: "Gift not found" }, { status: 404 });
    const accessError = await eventAccessError(target.wishlist.eventId);
    if (accessError) return accessError;
    const order = await createGroupGiftOrder({
      wishlistItemId: parsed.data.wishlistItemId,
      amount: parsed.data.amount,
      contributorName: parsed.data.contributorName,
      contributorEmail: parsed.data.contributorEmail || undefined,
      contributorPhone: parsed.data.contributorPhone || undefined,
      isAnonymous: parsed.data.isAnonymous,
      message: parsed.data.message || undefined,
      idempotencyKey: parsed.data.idempotencyKey
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to initialize contribution";
    const status = message.includes("disabled") ? 503 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
