import { eventAccessError } from "@/lib/event-access";
import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { getPublicEventPath } from "@/lib/utils";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const accessError = await eventAccessError(eventId);
  if (accessError) return accessError;
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { eventType: true, slug: true, title: true }
  });

  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const targetUrl = `${baseUrl}${getPublicEventPath(event.eventType, event.slug)}`;
  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") || "svg";

  if (format === "png") {
    const buffer = await QRCode.toBuffer(targetUrl, {
      width: 480,
      margin: 2,
      color: { dark: "#7A1C33", light: "#FAF7F2" }
    });
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `inline; filename="${event.slug}-qr.png"`
      }
    });
  }

  const svg = await QRCode.toString(targetUrl, {
    type: "svg",
    width: 320,
    margin: 2,
    color: { dark: "#7A1C33", light: "#FAF7F2" }
  });

  return new NextResponse(svg, {
    headers: { "Content-Type": "image/svg+xml" }
  });
}
