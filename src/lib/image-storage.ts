import sharp from "sharp";
import path from "node:path";
export const IMAGE_DIRECTORY = path.join(process.cwd(), "uploads", "images");
export const IMAGE_LIMIT = 5 * 1024 * 1024;
export const IMAGE_FILENAME = /^[a-f0-9-]{36}\.webp$/;
export async function prepareImage(bytes: Buffer) {
  if (!bytes.length || bytes.length > IMAGE_LIMIT) throw new Error("Choose an image smaller than 5 MB.");
  const input = sharp(bytes, { limitInputPixels: 40000000, animated: false });
  const metadata = await input.metadata();
  if (!metadata.format || !["jpeg", "png", "webp"].includes(metadata.format)) throw new Error("Choose a JPG, PNG or WebP image.");
  return input.rotate().resize(1800, 1800, { fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
}
