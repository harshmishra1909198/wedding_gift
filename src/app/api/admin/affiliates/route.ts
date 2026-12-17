import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { adminAffiliateSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const authRes = await requireRole([UserRole.SUPER_ADMIN]);
  if (authRes.error || !authRes.session) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  try {
    const body = await request.json();
    const parsed = adminAffiliateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid affiliate link" }, { status: 400 });
    }

    const affiliate = await prisma.affiliateLink.upsert({
      where: { baseDomain: parsed.data.baseDomain },
      update: {
        storeName: parsed.data.storeName,
        programName: parsed.data.programName,
        trackingTag: parsed.data.trackingTag,
        affiliateCode: parsed.data.affiliateCode,
        commissionRatePct: parsed.data.commissionRatePct,
        isActive: parsed.data.isActive
      },
      create: parsed.data
    });

    return NextResponse.json({ affiliate }, { status: 201 });
  } catch (error) {
    console.error("Admin affiliate error:", error);
    return NextResponse.json({ error: "Failed to save affiliate link" }, { status: 500 });
  }
}
