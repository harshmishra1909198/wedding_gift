import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { parseSearchImages } from "@/lib/product-images";
export async function GET(request: Request) {
  const auth = await requireAuth();
  if (!auth.session) return NextResponse.json({ error: "Please sign in to search images." }, { status: 401 });
  const query = new URL(request.url).searchParams.get("q")?.trim() || "";
  if (query.length < 2 || query.length > 160) return NextResponse.json({ error: "Enter a product name between 2 and 160 characters." }, { status: 400 });
  const key = process.env.SERPAPI_API_KEY?.trim();
  if (!key) return NextResponse.json({ error: "Online image search is not connected yet. Choose a library image or upload a photo for now.", code: "SEARCH_NOT_CONFIGURED" }, { status: 503 });
  if (!checkRateLimit(`image-search:${auth.session.user.id}`, 10, 60_000).allowed) return NextResponse.json({ error: "Too many searches. Please try again in a minute." }, { status: 429 });
  try {
    const params = new URLSearchParams({ engine: "google_images", q: query, api_key: key, safe: "active", gl: "in", hl: "en" });
    const response = await fetch(`https://serpapi.com/search.json?${params}`, { signal: AbortSignal.timeout(15000), cache: "no-store" });
    if (!response.ok) throw new Error("Provider unavailable");
    const data = await response.json();
    if (data.error) throw new Error("Provider unavailable");
    return NextResponse.json({ images: parseSearchImages(data) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return NextResponse.json({ error: "Image search is temporarily unavailable. Try again or upload a photo." }, { status: 502 }); }
}
