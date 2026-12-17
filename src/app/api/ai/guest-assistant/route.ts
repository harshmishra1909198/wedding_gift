import { eventAccessError } from "@/lib/event-access";
import { NextResponse } from "next/server";
import { AIMode } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { aiGuestAssistantSchema } from "@/lib/validation";
import { runGuestGiftAssistant } from "@/lib/ai";
import { getFeatureFlags } from "@/lib/feature-flags";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { expireStaleReservations } from "@/lib/reservations";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`ai-guest:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many assistant queries. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = aiGuestAssistantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid assistant request" },
        { status: 400 }
      );
    }

    const accessError = await eventAccessError(parsed.data.eventId);
    if (accessError) return accessError;
    await expireStaleReservations(parsed.data.eventId);

    const event = await prisma.event.findUnique({
      where: { id: parsed.data.eventId },
      include: {
        wishlists: {
          where: { isDefault: true },
          include: {
            items: {
              include: { category: true },
              orderBy: { displayOrder: "asc" }
            }
          }
        }
      }
    });

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const flags = getFeatureFlags();
    const rawItems = event.wishlists[0]?.items ?? [];

    const mappedItems = rawItems.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      categoryName: item.category.name,
      estimatedPrice: Number(item.estimatedPrice),
      status: item.status,
      requiredQuantity: item.requiredQuantity,
      reservedQuantity: item.reservedQuantity,
      purchasedQuantity: item.purchasedQuantity,
      allowGroupGifting: item.allowGroupGifting,
      targetAmount: item.targetAmount ? Number(item.targetAmount) : null,
      collectedAmount: Number(item.collectedAmount),
      productUrl: item.productUrl
    }));

    const result = await runGuestGiftAssistant({
      eventTitle: event.title,
      query: parsed.data.query,
      language: parsed.data.language,
      budgetInr: parsed.data.budgetInr,
      groupGiftingEnabled: flags.groupGifting,
      items: mappedItems
    });

    await prisma.aIConversation.create({
      data: {
        eventId: event.id,
        mode: AIMode.GUEST_ASSISTANT,
        language: parsed.data.language,
        promptSummary: parsed.data.query.slice(0, 240),
        messagesJson: [{ role: "user", content: parsed.data.query }, { role: "assistant", content: result.reply }],
        recommendationsJson: result.recommendations as unknown as object,
        provider: result.provider
      }
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("AI guest assistant error:", error);
    return NextResponse.json({ error: "AI assistant is temporarily unavailable" }, { status: 500 });
  }
}
