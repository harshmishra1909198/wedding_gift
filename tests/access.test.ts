import { describe, it, expect, vi, beforeEach } from "vitest";
const mocks = vi.hoisted(() => ({ findUnique: vi.fn(), requireAuth: vi.fn(), canManageEvent: vi.fn(), cookieGet: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { event: { findUnique: mocks.findUnique } } }));
vi.mock("@/lib/auth", () => ({ requireAuth: mocks.requireAuth, canManageEvent: mocks.canManageEvent }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: mocks.cookieGet }) }));
import { canViewEvent, eventAccessToken } from "@/lib/event-access";
describe("private event access", () => {
 beforeEach(() => { vi.resetAllMocks(); process.env.AUTH_SECRET = "isolated-test-secret"; mocks.findUnique.mockResolvedValue({ visibility: "PRIVATE", accessCodeHash: "hash" }); mocks.requireAuth.mockResolvedValue({ session: null }); });
 it("allows public events without login", async () => { mocks.findUnique.mockResolvedValue({ visibility: "PUBLIC" }); expect(await canViewEvent("event")).toBe(true); });
 it("denies a private event without a cookie", async () => { expect(await canViewEvent("event")).toBe(false); });
 it("accepts a valid code-unlock cookie", async () => { mocks.cookieGet.mockReturnValue({ value: eventAccessToken("event", "hash", Date.now() + 10000) }); expect(await canViewEvent("event")).toBe(true); });
 it("rejects an expired cookie", async () => { mocks.cookieGet.mockReturnValue({ value: eventAccessToken("event", "hash", Date.now() - 1) }); expect(await canViewEvent("event")).toBe(false); });
 it("rejects replay on another event", async () => { mocks.cookieGet.mockReturnValue({ value: eventAccessToken("another", "hash", Date.now() + 10000) }); expect(await canViewEvent("event")).toBe(false); });
 it("invalidates cookies when the access code is changed", async () => { mocks.cookieGet.mockReturnValue({ value: eventAccessToken("event", "old-hash", Date.now() + 10000) }); expect(await canViewEvent("event")).toBe(false); });
 it("permits an authenticated event manager", async () => { mocks.requireAuth.mockResolvedValue({ session: { user: { id: "owner", role: "COUPLE" } } }); mocks.canManageEvent.mockResolvedValue(true); expect(await canViewEvent("event")).toBe(true); });
});
