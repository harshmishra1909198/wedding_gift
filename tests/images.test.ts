import { describe, it, expect } from "vitest";
import sharp from "sharp";
import { prepareImage, IMAGE_LIMIT, IMAGE_FILENAME } from "@/lib/image-storage";
import { createWishlistItemSchema } from "@/lib/validation";
describe("uploaded images", () => {
 it("converts real image bytes to WebP", async () => { const png = await sharp({ create: { width: 10, height: 10, channels: 3, background: "red" } }).png().toBuffer(); const output = await prepareImage(png); expect((await sharp(output).metadata()).format).toBe("webp"); });
 it("rejects non-image and oversized bytes", async () => { await expect(prepareImage(Buffer.from("not an image"))).rejects.toThrow(); await expect(prepareImage(Buffer.alloc(IMAGE_LIMIT + 1))).rejects.toThrow(); });
 it("rejects SVG input", async () => { await expect(prepareImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>'))).rejects.toThrow(); });
 it("allows uploaded image paths but not arbitrary relative paths", () => { const gift = { name: "Gift", categoryId: "category", estimatedPrice: 100 }; expect(createWishlistItemSchema.safeParse({ ...gift, imageUrl: "/api/images/11111111-1111-1111-1111-111111111111.webp" }).success).toBe(true); expect(createWishlistItemSchema.safeParse({ ...gift, imageUrl: "/api/secret" }).success).toBe(false); expect(IMAGE_FILENAME.test("../../secret")).toBe(false); });
});
