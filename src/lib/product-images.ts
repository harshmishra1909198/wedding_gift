export interface PickerImage { id: string; title: string; url: string; thumbnail: string; source?: string; sourceUrl?: string }
export const PRODUCT_IMAGES: PickerImage[] = [
  ["microwave", "Microwave oven"], ["refrigerator", "Refrigerator"], ["television", "Television"],
  ["speaker", "Speaker"], ["sofa", "Sofa"], ["lamp", "Table lamp"],
  ["coffee-set", "Coffee set"], ["cooking-pot", "Cookware"], ["dinner-set", "Dinner set"],
  ["headphones", "Headphones"], ["camera", "Camera"], ["luggage", "Travel luggage"]
].map(([id, title]) => ({ id, title, url: `/product-images/${id}.webp`, thumbnail: `/product-images/${id}.webp` }));

// Only HTTPS public hostnames are accepted as provider image/source URLs.
export function publicImageUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 500) return null;
  try {
    const url = new URL(value); const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || url.username || url.password || url.port || !host.includes(".") || /^[\d.]+$/.test(host) || host.includes(":") || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return null;
    return url.href;
  } catch { return null; }
}
export function parseSearchImages(data: { images_results?: unknown }): PickerImage[] {
  if (!Array.isArray(data.images_results)) return [];
  const seen = new Set<string>();
  return data.images_results.flatMap((raw: unknown, index) => {
    if (!raw || typeof raw !== "object") return [];
    const item = raw as Record<string, unknown>;
    const url = publicImageUrl(item.original); const thumbnail = publicImageUrl(item.thumbnail);
    if (!url || !thumbnail || seen.has(url)) return [];
    seen.add(url);
    return [{ id: `google-${index}`, title: typeof item.title === "string" ? item.title.slice(0, 180) : "Product image", url, thumbnail, source: typeof item.source === "string" ? item.source.slice(0, 100) : "Google Images", sourceUrl: publicImageUrl(item.link) || undefined }];
  }).slice(0, 24);
}
