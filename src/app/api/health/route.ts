import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getFeatureFlags } from "@/lib/feature-flags";

export async function GET() {
  const flags = getFeatureFlags();
  let dbConnected = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbConnected = true;
  } catch {
    dbConnected = false;
  }

  return NextResponse.json({
    status: dbConnected ? "ok" : "degraded",
    app: "GiftSetu AI",
    database: dbConnected ? "connected" : "disconnected",
    features: flags,
    timestamp: new Date().toISOString()
  }, { status: dbConnected ? 200 : 503 });
}
