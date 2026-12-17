import { NextResponse } from "next/server";
import { expireStaleReservations } from "@/lib/reservations";
import { auth } from "@/lib/auth";
import { UserRole } from "@prisma/client";

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const headerSecret = request.headers.get("x-cron-secret");
  const session = await auth();

  const isCron = Boolean(cronSecret && headerSecret === cronSecret);
  const isAdmin = session?.user?.role === UserRole.SUPER_ADMIN;

  if (!isCron && !isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await expireStaleReservations();
  return NextResponse.json(result);
}
