import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { reserveGiftItem, updateReservationStatusByCode, expireStaleReservations } from "@/lib/reservations";
import { reservationPayment, reviewReservationPayment } from "@/lib/reservation-payments";
// Uses isolated fixtures in the configured development database. Never targets production.
const enabled = process.env.RUN_DB_TESTS === "1" && process.env.NODE_ENV !== "production";
describe.skipIf(!enabled)("MySQL reservation concurrency", () => {
 let userId: string; let eventId: string; let wishlistId: string; let categoryId: string;
 beforeAll(async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const user = await prisma.user.create({ data: { name: "Integration fixture", email: `integration-${suffix}@example.invalid` } }); userId = user.id;
  const category = await prisma.productCategory.create({ data: { name: "Test", slug: `test-${suffix}` } }); categoryId = category.id;
  const event = await prisma.event.create({ data: { ownerId: user.id, title: "Integration test", slug: `test-${suffix}`, eventDate: new Date(), location: "Test only" } }); eventId = event.id;
  const wishlist = await prisma.wishlist.create({ data: { eventId, title: "Test wishlist", isDefault: true } }); wishlistId = wishlist.id;
 });
 afterAll(async () => { if (userId) await prisma.user.delete({ where: { id: userId } }); if (categoryId) await prisma.productCategory.delete({ where: { id: categoryId } }); await prisma.$disconnect(); });
 const reserve = (id: string) => reserveGiftItem({ wishlistItemId: id, quantity: 1, guestName: "Test guest", isAnonymous: false, whatsappConsent: false });
 it("allows exactly one of two guests to reserve the last unit", async () => { const item = await prisma.wishlistItem.create({ data: { wishlistId, categoryId, name: "One unit", estimatedPrice: 100 } }); const results = await Promise.allSettled([reserve(item.id), reserve(item.id)]); expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1); const updated = await prisma.wishlistItem.findUniqueOrThrow({ where: { id: item.id } }); expect(updated.reservedQuantity).toBe(1); });
 it("does not count concurrent purchase confirmations twice", async () => { const item = await prisma.wishlistItem.create({ data: { wishlistId, categoryId, name: "Confirm once", estimatedPrice: 100 } }); const { reservation } = await reserve(item.id); const results = await Promise.allSettled([updateReservationStatusByCode(reservation.reservationCode, "MARK_PURCHASED"), updateReservationStatusByCode(reservation.reservationCode, "MARK_PURCHASED")]); expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1); const updated = await prisma.wishlistItem.findUniqueOrThrow({ where: { id: item.id } }); expect(updated.purchasedQuantity).toBe(1); expect(updated.reservedQuantity).toBe(0); });
 it("releases an expired reservation and rejects stale confirmation", async () => { const item = await prisma.wishlistItem.create({ data: { wishlistId, categoryId, name: "Expires", estimatedPrice: 100 } }); const { reservation } = await reserve(item.id); await prisma.giftReservation.update({ where: { id: reservation.id }, data: { expiresAt: new Date(Date.now() - 1000) } }); await expireStaleReservations(eventId); await expect(updateReservationStatusByCode(reservation.reservationCode, "MARK_PURCHASED")).rejects.toThrow(); expect((await prisma.wishlistItem.findUniqueOrThrow({ where: { id: item.id } })).reservedQuantity).toBe(0); });
 it("snapshots the payee and amount, holds reported payments, and confirms exactly once", async () => {
  await prisma.event.update({ where: { id: eventId }, data: { upiId: "fixture@upi", upiName: "Fixture Host" } });
  const item = await prisma.wishlistItem.create({ data: { wishlistId, categoryId, name: "UPI fixture", estimatedPrice: 125.50, requiredQuantity: 2 } });
  const { reservation } = await reserveGiftItem({ wishlistItemId: item.id, quantity: 2, guestName: "Test guest", isAnonymous: false, whatsappConsent: false });
  await expect(reservationPayment(reservation.reservationCode, "REPORT", "123456789012")).rejects.toThrow("Open payment details");
  const details = await reservationPayment(reservation.reservationCode, "DETAILS");
  expect(Number(details.paymentAmount)).toBe(251);
  await prisma.event.update({ where: { id: eventId }, data: { upiId: "changed@upi" } });
  await prisma.wishlistItem.update({ where: { id: item.id }, data: { estimatedPrice: 500 } });
  const report = await reservationPayment(reservation.reservationCode, "REPORT", "123456789012");
  expect(report.paymentUpiId).toBe("fixture@upi"); expect(Number(report.paymentAmount)).toBe(251);
  expect(report.status).toBe("ACTIVE"); expect(report.paymentStatus).toBe("PENDING");
  await prisma.giftReservation.update({ where: { id: reservation.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
  await expireStaleReservations(eventId);
  expect((await prisma.giftReservation.findUniqueOrThrow({ where: { id: reservation.id } })).status).toBe("ACTIVE");
  await expect(updateReservationStatusByCode(reservation.reservationCode, "CANCEL")).rejects.toThrow("awaiting host verification");
  await expect(reviewReservationPayment("wrong-event", reservation.id, "CONFIRM", userId)).rejects.toThrow("not found");
  await Promise.all([reviewReservationPayment(eventId, reservation.id, "CONFIRM", userId), reviewReservationPayment(eventId, reservation.id, "CONFIRM", userId)]);
  const paid = await prisma.wishlistItem.findUniqueOrThrow({ where: { id: item.id } });
  expect(paid.purchasedQuantity).toBe(2); expect(paid.reservedQuantity).toBe(0);
  expect((await reservationPayment(reservation.reservationCode, "DETAILS")).paymentStatus).toBe("CONFIRMED");
 });
 it("rejects reused UTRs and allows correction after host rejection", async () => {
  const item = await prisma.wishlistItem.create({ data: { wishlistId, categoryId, name: "Review fixture", estimatedPrice: 100 } });
  const { reservation } = await reserve(item.id);
  await reservationPayment(reservation.reservationCode, "DETAILS");
  await expect(reservationPayment(reservation.reservationCode, "REPORT", "123456789012")).rejects.toThrow();
  await reservationPayment(reservation.reservationCode, "REPORT", "123456789013");
  await reviewReservationPayment(eventId, reservation.id, "REJECT", userId);
  expect((await reservationPayment(reservation.reservationCode, "DETAILS")).paymentStatus).toBe("REJECTED");
  expect((await reservationPayment(reservation.reservationCode, "REPORT", "123456789014")).paymentStatus).toBe("PENDING");
 });
 it("does not offer payment when the host has not enabled it", async () => {
  await prisma.event.update({ where: { id: eventId }, data: { upiId: null, upiName: null } });
  const item = await prisma.wishlistItem.create({ data: { wishlistId, categoryId, name: "Disabled UPI", estimatedPrice: 100 } });
  const { reservation } = await reserve(item.id);
  await expect(reservationPayment(reservation.reservationCode, "DETAILS")).rejects.toThrow("not enabled");
 });
});
