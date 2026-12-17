import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const categories = await prisma.productCategory.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: "asc" }
  });
  return NextResponse.json({ categories });
}
