import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { requireAuth } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { IMAGE_DIRECTORY, IMAGE_LIMIT, prepareImage } from "@/lib/image-storage";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.session) return NextResponse.json({ error: "Please sign in to upload photos." }, { status: 401 });
  if (!checkRateLimit(`upload:${auth.session.user.id}`, 30, 60_000).allowed) return NextResponse.json({ error: "Too many uploads. Please wait a minute." }, { status: 429 });
  // Bound the entire multipart body, including requests without Content-Length.
  const reader = request.body?.getReader();
  if (!reader) return NextResponse.json({ error: "Choose an image." }, { status: 400 });
  const chunks: Uint8Array[] = []; let size = 0;
  while (true) {
    const { value, done } = await reader.read(); if (done) break;
    size += value.byteLength;
    if (size > IMAGE_LIMIT + 65536) { await reader.cancel(); return NextResponse.json({ error: "Choose an image smaller than 5 MB." }, { status: 413 }); }
    chunks.push(value);
  }
  let image: Buffer;
  try {
    const form = await new Response(Buffer.concat(chunks), { headers: { "Content-Type": request.headers.get("content-type") || "" } }).formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new Error("Missing file");
    image = await prepareImage(Buffer.from(await file.arrayBuffer()));
  } catch { return NextResponse.json({ error: "Choose a valid JPG, PNG or WebP image under 5 MB." }, { status: 400 }); }
  try {
    await mkdir(IMAGE_DIRECTORY, { recursive: true });
    const filename = `${randomUUID()}.webp`;
    await writeFile(path.join(IMAGE_DIRECTORY, filename), image, { flag: "wx" });
    return NextResponse.json({ url: `/api/images/${filename}` }, { status: 201 });
  } catch { return NextResponse.json({ error: "Photo could not be saved. Please try again." }, { status: 500 }); }
}
