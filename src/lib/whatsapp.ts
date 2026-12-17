import { NotificationChannel, NotificationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getFeatureFlags } from "@/lib/feature-flags";

export type WhatsAppTemplateName =
  | "gift_reservation_confirmation"
  | "reservation_expiration_notice"
  | "payment_confirmation"
  | "couple_thank_you";

export async function sendWhatsAppTemplateNotification(params: {
  recipientPhone: string | null | undefined;
  templateName: WhatsAppTemplateName;
  parameters: string[];
  consentVerified: boolean;
  eventId?: string;
  guestId?: string;
  userId?: string;
}) {
  const flags = getFeatureFlags();
  const phone = params.recipientPhone?.replace(/[^0-9]/g, "");

  if (!phone) {
    return { sent: false, status: NotificationStatus.SKIPPED, reason: "No phone number provided" };
  }

  if (!params.consentVerified) {
    await prisma.notification.create({
      data: {
        eventId: params.eventId,
        guestId: params.guestId,
        userId: params.userId,
        channel: NotificationChannel.WHATSAPP,
        templateName: params.templateName,
        recipient: phone,
        payload: { parameters: params.parameters },
        status: NotificationStatus.SKIPPED,
        consentVerified: false,
        errorMessage: "User/guest WhatsApp consent not granted"
      }
    });
    return { sent: false, status: NotificationStatus.SKIPPED, reason: "Consent required" };
  }

  if (!flags.whatsapp) {
    await prisma.notification.create({
      data: {
        eventId: params.eventId,
        guestId: params.guestId,
        userId: params.userId,
        channel: NotificationChannel.WHATSAPP,
        templateName: params.templateName,
        recipient: phone,
        payload: { parameters: params.parameters },
        status: NotificationStatus.QUEUED,
        consentVerified: true,
        errorMessage: "FEATURE_WHATSAPP is disabled; queued for manual or future dispatch"
      }
    });
    return { sent: false, status: NotificationStatus.QUEUED, reason: "WhatsApp Cloud API disabled by feature flag" };
  }

  try {
    const version = process.env.WHATSAPP_API_VERSION || "v21.0";
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!;
    const token = process.env.WHATSAPP_ACCESS_TOKEN!;

    const res = await fetch(
      `https://graph.facebook.com/${version}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: phone,
          type: "template",
          template: {
            name: params.templateName,
            language: { code: "en" },
            components: [
              {
                type: "body",
                parameters: params.parameters.map((text) => ({ type: "text", text }))
              }
            ]
          }
        })
      }
    );

    const data = await res.json();
    const messageId = data?.messages?.[0]?.id ?? null;

    await prisma.notification.create({
      data: {
        eventId: params.eventId,
        guestId: params.guestId,
        userId: params.userId,
        channel: NotificationChannel.WHATSAPP,
        templateName: params.templateName,
        recipient: phone,
        payload: { parameters: params.parameters },
        status: res.ok ? NotificationStatus.SENT : NotificationStatus.FAILED,
        externalMessageId: messageId,
        consentVerified: true,
        errorMessage: res.ok ? null : JSON.stringify(data?.error ?? "Unknown WhatsApp API error").slice(0, 250)
      }
    });

    return { sent: res.ok, status: res.ok ? NotificationStatus.SENT : NotificationStatus.FAILED, messageId };
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Network error";
    await prisma.notification.create({
      data: {
        eventId: params.eventId,
        guestId: params.guestId,
        userId: params.userId,
        channel: NotificationChannel.WHATSAPP,
        templateName: params.templateName,
        recipient: phone,
        payload: { parameters: params.parameters },
        status: NotificationStatus.FAILED,
        consentVerified: true,
        errorMessage: msg.slice(0, 250)
      }
    });
    return { sent: false, status: NotificationStatus.FAILED, reason: msg };
  }
}
