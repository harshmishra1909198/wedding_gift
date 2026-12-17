import { readFile } from "node:fs/promises";
import path from "node:path";
import { IMAGE_DIRECTORY, IMAGE_FILENAME } from "@/lib/image-storage";
export const runtime = "nodejs";
export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;
  if (!IMAGE_FILENAME.test(filename)) return new Response("Not found", { status: 404 });
  try {
    const image = await readFile(path.join(IMAGE_DIRECTORY, filename));
    return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch { return new Response("Not found", { status: 404 }); }
}
