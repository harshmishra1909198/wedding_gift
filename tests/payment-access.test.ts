import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ auth: vi.fn(), event: vi.fn(), transaction: vi.fn(), review: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireAuth: mocks.auth }));
vi.mock("@/lib/prisma", () => ({ prisma: { event: { findUnique: mocks.event }, $transaction: mocks.transaction } }));
vi.mock("@/lib/reservation-payments", () => ({ reviewReservationPayment: mocks.review }));
import { PATCH as settings } from "@/app/api/events/[eventId]/payment-settings/route";
import { PATCH as review } from "@/app/api/events/[eventId]/payment-review/route";
const context = { params: Promise.resolve({ eventId: "event" }) };
const request = () => new Request("http://localhost/api", { method: "PATCH", body: JSON.stringify({ reservationId: "reservation", action: "CONFIRM", enabled: true, upiId: "host@upi", upiName: "Host" }) });
describe("payment owner authorization", () => {
 beforeEach(() => { vi.clearAllMocks(); mocks.event.mockResolvedValue({ ownerId: "owner" }); });
 it("requires sign-in for both operations", async () => {
  mocks.auth.mockResolvedValue({ session: null });
  expect((await settings(request(), context)).status).toBe(401);
  expect((await review(request(), context)).status).toBe(401);
 });
 it("does not let another account change the recipient or verify money", async () => {
  mocks.auth.mockResolvedValue({ session: { user: { id: "planner", role: "PLANNER" } } });
  expect((await settings(request(), context)).status).toBe(403);
  expect((await review(request(), context)).status).toBe(403);
  expect(mocks.transaction).not.toHaveBeenCalled(); expect(mocks.review).not.toHaveBeenCalled();
 });
 it("allows the host to review only their event", async () => {
  mocks.auth.mockResolvedValue({ session: { user: { id: "owner", role: "COUPLE" } } });
  expect((await review(request(), context)).status).toBe(200);
  expect(mocks.review).toHaveBeenCalledWith("event", "reservation", "CONFIRM", "owner");
 });
});
