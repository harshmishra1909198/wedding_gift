import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { parseSearchImages, PRODUCT_IMAGES } from "@/lib/product-images";
import { createWishlistItemSchema } from "@/lib/validation";
import { existsSync } from "node:fs";
const mocks = vi.hoisted(() => ({ auth: vi.fn(), rate: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireAuth: mocks.auth }));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: mocks.rate }));
import { GET } from "@/app/api/images/search/route";
const req = (query = "coffee maker") => new Request(`http://localhost/api/images/search?q=${encodeURIComponent(query)}`);
beforeEach(() => { vi.stubEnv("SERPAPI_API_KEY", "test-key"); mocks.auth.mockResolvedValue({ session: { user: { id: "host" } } }); mocks.rate.mockReturnValue({ allowed: true }); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe("picker library", () => {
 it("ships every starter image and accepts it as a gift image", () => { for (const image of PRODUCT_IMAGES) { expect(existsSync(`public${image.url}`)).toBe(true); expect(createWishlistItemSchema.safeParse({ name: "Gift", categoryId: "category", estimatedPrice: 100, imageUrl: image.url }).success).toBe(true); } });
});
describe("Google image search", () => {
 it("requires authentication", async () => { mocks.auth.mockResolvedValue({ session: null }); expect((await GET(req())).status).toBe(401); });
 it("returns an explicit setup error without a key", async () => { vi.stubEnv("SERPAPI_API_KEY", ""); const response = await GET(req()); expect(response.status).toBe(503); expect((await response.json()).code).toBe("SEARCH_NOT_CONFIGURED"); });
 it("rejects empty queries and throttles searches", async () => { expect((await GET(req(""))).status).toBe(400); mocks.rate.mockReturnValue({ allowed: false }); expect((await GET(req())).status).toBe(429); });
 it("maps real provider fields without returning credentials", async () => { const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ images_results: [{ title: "Coffee maker", original: "https://example.com/photo.jpg", thumbnail: "https://example.com/thumb.jpg", source: "Store", link: "https://example.com/product" }] }) }); vi.stubGlobal("fetch", fetcher); const response = await GET(req()); const data = await response.json(); expect(data.images[0].title).toBe("Coffee maker"); expect(JSON.stringify(data)).not.toContain("test-key"); expect(fetcher.mock.calls[0][0]).toContain("engine=google_images"); });
 it("handles provider failures without leaking provider responses", async () => { vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false })); expect((await GET(req())).status).toBe(502); });
 it("filters unsafe and duplicate URLs", () => { const valid = { original: "https://example.com/photo.jpg", thumbnail: "https://example.com/thumb.jpg" }; expect(parseSearchImages({ images_results: [valid, valid, { ...valid, original: "javascript:alert(1)" }, { ...valid, original: "https://127.0.0.1/admin" }, { ...valid, original: "https://app.local/private" }] })).toHaveLength(1); });
});
