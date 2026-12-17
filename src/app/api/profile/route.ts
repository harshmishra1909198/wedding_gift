import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { updateProfileSchema } from "@/lib/validation";

export async function GET() {
  const authRes = await requireAuth();
  if (authRes.error || !authRes.session) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  const user = await prisma.user.findUnique({
    where: { id: authRes.session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      preferredLanguage: true,
      whatsappConsent: true,
      whatsappConsentAt: true,
      privacyHideAmounts: true,
      privacyHideGuestNames: true,
      businessName: true,
      businessLogoUrl: true,
      createdAt: true,
      subscriptions: {
        include: { plan: true },
        orderBy: { createdAt: "desc" }
      }
    }
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  const authRes = await requireAuth();
  if (authRes.error || !authRes.session) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  try {
    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile data" },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: authRes.session.user.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone || null } : {}),
        ...(parsed.data.preferredLanguage !== undefined
          ? { preferredLanguage: parsed.data.preferredLanguage }
          : {}),
        ...(parsed.data.whatsappConsent !== undefined
          ? {
              whatsappConsent: parsed.data.whatsappConsent,
              whatsappConsentAt: parsed.data.whatsappConsent ? new Date() : null
            }
          : {}),
        ...(parsed.data.privacyHideAmounts !== undefined
          ? { privacyHideAmounts: parsed.data.privacyHideAmounts }
          : {}),
        ...(parsed.data.privacyHideGuestNames !== undefined
          ? { privacyHideGuestNames: parsed.data.privacyHideGuestNames }
          : {}),
        ...(parsed.data.businessName !== undefined ? { businessName: parsed.data.businessName } : {}),
        ...(parsed.data.businessLogoUrl !== undefined
          ? { businessLogoUrl: parsed.data.businessLogoUrl || null }
          : {})
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        preferredLanguage: true,
        whatsappConsent: true,
        privacyHideAmounts: true,
        privacyHideGuestNames: true,
        businessName: true,
        businessLogoUrl: true
      }
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
