import { contributionCapacity } from "@/lib/direct-contributions";
import type { WishlistItem } from "@prisma/client";
import Razorpay from "razorpay";
import { ContributionStatus, GiftStatus, PaymentGateway, PaymentStatus, RefundStatus, SettlementModel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getFeatureFlags } from "@/lib/feature-flags";
import { verifyHmacSha256 } from "@/lib/crypto";

function getRazorpayClient() {
  const flags = getFeatureFlags();
  if (!flags.razorpay) {
    throw new Error(
      "Razorpay payments are disabled until compliant merchant settlement credentials are configured."
    );
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!
  });
}

export function verifyRazorpayCheckoutSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string
): boolean {
  const body = `${orderId}|${paymentId}`;
  return verifyHmacSha256(body, signature, secret);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string,
  webhookSecret: string
): boolean {
  return verifyHmacSha256(rawBody, signature, webhookSecret);
}

export async function createGroupGiftOrder(params: {
  wishlistItemId: string;
  amount: number;
  contributorName: string;
  contributorEmail?: string;
  contributorPhone?: string;
  isAnonymous: boolean;
  message?: string;
  idempotencyKey: string;
}) {
  const flags = getFeatureFlags();
  if (!flags.groupGifting || !flags.razorpay) {
    throw new Error(
      "Group gifting online payments are currently disabled. Enable FEATURE_RAZORPAY and FEATURE_GROUP_GIFTING only with a compliant Razorpay settlement model."
    );
  }

  // Idempotency check: return existing payment/order if already created
  const existingPayment = await prisma.payment.findUnique({
    where: { idempotencyKey: params.idempotencyKey },
    include: { contribution: true }
  });
  if (existingPayment) {
    return {
      orderId: existingPayment.gatewayOrderId,
      amount: Number(existingPayment.amount),
      currency: existingPayment.currency,
      paymentId: existingPayment.id,
      keyId: process.env.RAZORPAY_KEY_ID!
    };
  }

  const item = await prisma.wishlistItem.findUnique({
    where: { id: params.wishlistItemId },
    include: { wishlist: true }
  });
  if (!item || !item.allowGroupGifting) {
    throw new Error("Group gifting is not enabled for this wishlist item");
  }

  const target = Number(item.targetAmount ?? item.estimatedPrice);
  const collected = Number(item.collectedAmount);
  const remaining = Math.max(0, target - collected);

  if (remaining <= 0 || item.status === GiftStatus.FULLY_FUNDED) {
    throw new Error("This gift is already fully funded");
  }
  if (params.amount > remaining) {
    throw new Error(`Maximum remaining contribution needed is ₹${remaining}`);
  }

  const razorpay = getRazorpayClient();
  const order = await razorpay.orders.create({
    amount: Math.round(params.amount * 100), // paise
    currency: "INR",
    receipt: `gs_${item.id.slice(-8)}_${Date.now()}`,
    notes: {
      wishlistItemId: item.id,
      eventId: item.wishlist.eventId,
      settlementModel: flags.settlementModel
    }
  });

  const settlementModel =
    flags.settlementModel === "ROUTE_SPLIT"
      ? SettlementModel.ROUTE_SPLIT
      : SettlementModel.DIRECT_MERCHANT_SETTLEMENT;

  const result = await prisma.$transaction(async (tx) => {
    const [lockedItem] = await tx.$queryRaw<WishlistItem[]>`SELECT * FROM WishlistItem WHERE id = ${item.id} FOR UPDATE`;
    if (!lockedItem || (await contributionCapacity(tx, lockedItem)).lt(params.amount)) {
      throw new Error("The available gift balance has changed. Please refresh and try again.");
    }
    const guest = await tx.guest.create({
      data: {
        eventId: item.wishlist.eventId,
        name: params.contributorName,
        email: params.contributorEmail || null,
        phone: params.contributorPhone || null
      }
    });

    const payment = await tx.payment.create({
      data: {
        eventId: item.wishlist.eventId,
        gateway: PaymentGateway.RAZORPAY,
        gatewayOrderId: order.id,
        settlementModel,
        amount: params.amount,
        currency: "INR",
        status: PaymentStatus.CREATED,
        idempotencyKey: params.idempotencyKey
      }
    });

    await tx.giftContribution.create({
      data: {
        wishlistItemId: item.id,
        eventId: item.wishlist.eventId,
        guestId: guest.id,
        paymentId: payment.id,
        contributorName: params.contributorName,
        contributorEmail: params.contributorEmail || null,
        contributorPhone: params.contributorPhone || null,
        amount: params.amount,
        isAnonymous: params.isAnonymous,
        message: params.message || null,
        status: ContributionStatus.PENDING
      }
    });

    return payment;
  });

  return {
    orderId: order.id,
    amount: params.amount,
    currency: "INR",
    paymentId: result.id,
    keyId: process.env.RAZORPAY_KEY_ID!
  };
}

export async function finalizeCapturedPayment(params: {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature?: string;
  webhookEventId?: string;
  rawPayload?: unknown;
}) {
  return prisma.$transaction(async (tx) => {
    if (params.webhookEventId) {
      const duplicateWebhook = await tx.payment.findUnique({
        where: { webhookEventId: params.webhookEventId }
      });
      if (duplicateWebhook) {
        return { alreadyProcessed: true, payment: duplicateWebhook };
      }
    }

    const payment = await tx.payment.findUnique({
      where: { gatewayOrderId: params.gatewayOrderId },
      include: { contribution: true }
    });

    if (!payment) {
      throw new Error("Payment order not found");
    }

    if (payment.status === PaymentStatus.CAPTURED) {
      return { alreadyProcessed: true, payment };
    }

    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        gatewayPaymentId: params.gatewayPaymentId,
        gatewaySignature: params.gatewaySignature ?? payment.gatewaySignature,
        webhookEventId: params.webhookEventId ?? payment.webhookEventId,
        status: PaymentStatus.CAPTURED,
        rawPayload: params.rawPayload ? (params.rawPayload as object) : undefined
      }
    });

    if (payment.contribution && payment.contribution.status !== ContributionStatus.COMPLETED) {
      await tx.giftContribution.update({
        where: { id: payment.contribution.id },
        data: { status: ContributionStatus.COMPLETED }
      });

      const item = await tx.wishlistItem.findUnique({
        where: { id: payment.contribution.wishlistItemId }
      });

      if (item) {
        const nextCollected = Number(item.collectedAmount) + Number(payment.contribution.amount);
        const target = Number(item.targetAmount ?? item.estimatedPrice);
        const nextStatus =
          nextCollected >= target ? GiftStatus.FULLY_FUNDED : GiftStatus.PARTIALLY_FUNDED;

        await tx.wishlistItem.update({
          where: { id: item.id },
          data: {
            collectedAmount: nextCollected,
            status: nextStatus
          }
        });
      }
    }

    return { alreadyProcessed: false, payment: updatedPayment };
  });
}

export async function processPaymentRefund(params: {
  paymentId: string;
  amount: number;
  reason: string;
  initiatedById: string;
}) {
  const payment = await prisma.payment.findUnique({
    where: { id: params.paymentId },
    include: { contribution: true }
  });
  if (!payment || payment.status !== PaymentStatus.CAPTURED || !payment.gatewayPaymentId) {
    throw new Error("Only captured gateway payments can be refunded");
  }

  let gatewayRefundId: string | null = null;
  const flags = getFeatureFlags();
  if (flags.razorpay) {
    const razorpay = getRazorpayClient();
    const refund = await razorpay.payments.refund(payment.gatewayPaymentId, {
      amount: Math.round(params.amount * 100),
      notes: { reason: params.reason }
    });
    gatewayRefundId = refund.id;
  }

  return prisma.$transaction(async (tx) => {
    const refundRecord = await tx.refund.create({
      data: {
        paymentId: payment.id,
        gatewayRefundId,
        amount: params.amount,
        reason: params.reason,
        status: gatewayRefundId ? RefundStatus.PROCESSED : RefundStatus.PENDING,
        initiatedById: params.initiatedById
      }
    });

    const isFullRefund = params.amount >= Number(payment.amount);
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: isFullRefund ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED
      }
    });

    if (payment.contribution && isFullRefund) {
      await tx.giftContribution.update({
        where: { id: payment.contribution.id },
        data: { status: ContributionStatus.REFUNDED }
      });

      const item = await tx.wishlistItem.findUnique({
        where: { id: payment.contribution.wishlistItemId }
      });
      if (item) {
        const nextCollected = Math.max(0, Number(item.collectedAmount) - Number(payment.contribution.amount));
        const nextStatus =
          nextCollected > 0 ? GiftStatus.PARTIALLY_FUNDED : GiftStatus.AVAILABLE;
        await tx.wishlistItem.update({
          where: { id: item.id },
          data: { collectedAmount: nextCollected, status: nextStatus }
        });
      }
    }

    return refundRecord;
  });
}
