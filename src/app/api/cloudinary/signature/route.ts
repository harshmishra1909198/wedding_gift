import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getCloudinaryUploadSignature } from "@/lib/cloudinary";

export async function POST(request: Request) {
  const authRes = await requireAuth();
  if (authRes.error || !authRes.session) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  const body = await request.json().catch(() => ({}));
  const folder = typeof body?.folder === "string" ? body.folder : "giftsetu/events";
  const result = getCloudinaryUploadSignature(folder);

  if (!result.enabled) {
    return NextResponse.json(
      { enabled: false, message: "Cloudinary upload disabled; paste an HTTPS image URL instead." },
      { status: 200 }
    );
  }

  return NextResponse.json(result);
}
