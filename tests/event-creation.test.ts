import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ requireAuth: vi.fn(), subscription: vi.fn(), countEvents: vi.fn(), countCategories: vi.fn(), findEvent: vi.fn(), transaction: vi.fn(), createEvent: vi.fn(), createMember: vi.fn(), createWishlist: vi.fn(), createAudit: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireAuth: mocks.requireAuth }));
vi.mock("@/lib/prisma", () => ({ prisma: { subscription: { findFirst: mocks.subscription }, event: { count: mocks.countEvents, findUnique: mocks.findEvent }, productCategory: { count: mocks.countCategories }, $transaction: mocks.transaction } }));
import { POST } from "@/app/api/events/route";
import { createEventWithWishlistSchema } from "@/lib/validation";
const gift = { name: "Mixer grinder", categoryId: "kitchen", estimatedPrice: 2500, requiredQuantity: 1 };
const payload = { title: "Our wedding", location: "Delhi", eventDate: "2027-01-20", wishlistItems: [gift] };
const request = (body: unknown) => new Request("http://localhost/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
describe("event creation with wishlist", () => {
 beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireAuth.mockResolvedValue({ session: { user: { id: "host", role: "COUPLE" } }, error: null });
  mocks.subscription.mockResolvedValue(null); mocks.countEvents.mockResolvedValue(0); mocks.countCategories.mockResolvedValue(1); mocks.findEvent.mockResolvedValue(null);
  mocks.createEvent.mockResolvedValue({ id: "event", title: "Our wedding", eventType: "WEDDING", slug: "our-wedding" });
  mocks.createWishlist.mockResolvedValue({ id: "wishlist" });
  mocks.transaction.mockImplementation(async fn => fn({ event: { create: mocks.createEvent }, eventMember: { create: mocks.createMember }, wishlist: { create: mocks.createWishlist }, auditLog: { create: mocks.createAudit } }));
 });
 it("keeps event-only creation supported", () => { const { wishlistItems, ...event } = payload; expect(createEventWithWishlistSchema.parse(event).wishlistItems).toEqual([]); });
 it("rejects invalid nested gifts before writing any data", async () => { const result = await POST(request({ ...payload, wishlistItems: [{ ...gift, estimatedPrice: 0 }] })); expect(result.status).toBe(400); expect(mocks.transaction).not.toHaveBeenCalled(); });
 it("enforces the account wishlist limit", async () => { const result = await POST(request({ ...payload, wishlistItems: Array.from({ length: 21 }, () => gift) })); expect(result.status).toBe(403); expect(mocks.transaction).not.toHaveBeenCalled(); });
 it("rejects missing or inactive categories before creating the event", async () => { mocks.countCategories.mockResolvedValue(0); expect((await POST(request(payload))).status).toBe(400); expect(mocks.createEvent).not.toHaveBeenCalled(); });
 it("creates the event and nested gifts inside the same transaction", async () => { expect((await POST(request(payload))).status).toBe(201); expect(mocks.transaction).toHaveBeenCalledTimes(1); expect(mocks.createWishlist).toHaveBeenCalledWith({ data: expect.objectContaining({ eventId: "event", items: { create: [expect.objectContaining({ name: "Mixer grinder", categoryId: "kitchen", estimatedPrice: 2500, displayOrder: 1 })] } }) }); });
});
