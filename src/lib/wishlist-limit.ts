import type { Prisma } from "@prisma/client";

export async function canCreateWishlist(tx: Prisma.TransactionClient, ownerId: string, limit: number) {
  if (limit === 0) return true;
  await tx.$queryRaw`SELECT id FROM User WHERE id = ${ownerId} FOR UPDATE`;
  return await tx.wishlist.count({ where: { event: { ownerId } } }) < limit;
}
