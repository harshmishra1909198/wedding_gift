import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`register:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again in a minute." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: parsed.data.email }
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email,
          phone: parsed.data.phone || null,
          passwordHash,
          role: parsed.data.role,
          businessName: parsed.data.businessName || null,
          whatsappConsent: parsed.data.whatsappConsent,
          whatsappConsentAt: parsed.data.whatsappConsent ? new Date() : null
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          businessName: true,
          createdAt: true
        }
      });

      // Attach Free Plan by default if available
      const freePlan = await tx.subscriptionPlan.findUnique({ where: { code: "FREE" } });
      if (freePlan) {
        await tx.subscription.create({
          data: {
            userId: created.id,
            planId: freePlan.id,
            status: "ACTIVE"
          }
        });
      }

      await tx.auditLog.create({
        data: {
          actorUserId: created.id,
          action: "USER_REGISTERED",
          entityType: "User",
          entityId: created.id,
          ipAddress: ip,
          metadata: { role: created.role }
        }
      });

      return created;
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json({ error: "Failed to register user" }, { status: 500 });
  }
}
