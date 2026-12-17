import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { detectStoreFromUrl } from "@/lib/product-parser";
import { decorateAffiliateUrl } from "@/lib/utils";

const schema = z.object({
  url: z.string().url("Enter a valid product URL")
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid URL" },
        { status: 400 }
      );
    }

    const detected = detectStoreFromUrl(parsed.data.url);
    if (!detected.valid) {
      return NextResponse.json(
        { error: "This URL is not permitted or cannot be parsed." },
        { status: 400 }
      );
    }

    const affiliates = await prisma.affiliateLink.findMany({
      where: { isActive: true }
    });
    const decoratedUrl = decorateAffiliateUrl(parsed.data.url, affiliates);

    return NextResponse.json({
      storeName: detected.storeName,
      hostname: detected.hostname,
      suggestedTitle: detected.suggestedTitle,
      affiliateUrl: decoratedUrl
    });
  } catch (error) {
    console.error("Parse URL error:", error);
    return NextResponse.json({ error: "Failed to analyze product URL" }, { status: 500 });
  }
}
