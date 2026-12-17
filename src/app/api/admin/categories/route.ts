import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { adminCategorySchema } from "@/lib/validation";

export async function POST(request: Request) {
  const authRes = await requireRole([UserRole.SUPER_ADMIN]);
  if (authRes.error || !authRes.session) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  try {
    const body = await request.json();
    const parsed = adminCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid category" }, { status: 400 });
    }

    const category = await prisma.productCategory.create({
      data: {
        name: parsed.data.name,
        slug: parsed.data.slug,
        icon: parsed.data.icon,
        description: parsed.data.description
      }
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    console.error("Admin category error:", error);
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
  }
}
