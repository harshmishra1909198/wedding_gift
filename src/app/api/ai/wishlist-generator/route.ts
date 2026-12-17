import { NextResponse } from "next/server";
import { AIMode } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canManageEvent, requireAuth } from "@/lib/auth";
import { aiWishlistGeneratorSchema } from "@/lib/validation";
import { generateWishlistSuggestions } from "@/lib/ai";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const authRes = await requireAuth();
  if (authRes.error || !authRes.session) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit(`ai-wishlist:${authRes.session.user.id}:${ip}`, 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded. Try again shortly." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = aiWishlistGeneratorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid questionnaire input" },
        { status: 400 }
      );
    }

    const allowed = await canManageEvent(
      authRes.session.user.id,
      authRes.session.user.role,
      parsed.data.eventId
    );
    if (!allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const result = await generateWishlistSuggestions({
      weddingBudget: parsed.data.weddingBudget,
      homeSetupStatus: parsed.data.homeSetupStatus,
      existingItems: parsed.data.existingItems,
      lifestyle: parsed.data.lifestyle,
      personalInterests: parsed.data.personalInterests,
      preferredBrands: parsed.data.preferredBrands,
      preferredCategories: parsed.data.preferredCategories
    });

    await prisma.aIConversation.create({
      data: {
        eventId: parsed.data.eventId,
        userId: authRes.session.user.id,
        mode: AIMode.WISHLIST_GENERATOR,
        language: "en",
        promptSummary: `${parsed.data.homeSetupStatus} | ${parsed.data.weddingBudget}`,
        messagesJson: parsed.data,
        recommendationsJson: result.suggestions as unknown as object,
        provider: result.provider
      }
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("AI wishlist generator error:", error);
    return NextResponse.json({ error: "Failed to generate wishlist recommendations" }, { status: 500 });
  }
}
