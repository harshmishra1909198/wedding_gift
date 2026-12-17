import { z } from "zod";
import { PRODUCT_IMAGES } from "@/lib/product-images";
import {
  EventType,
  EventVisibility,
  GiftStatus,
  ItemPriority,
  PurchasePreference,
  RSVPStatus,
  UserRole
} from "@prisma/client";

const webUrl = z.string().trim().url().refine(value => /^https?:\/\//i.test(value), "Use an http or https URL");
const imageUrl = z.union([webUrl, z.string().refine(value => PRODUCT_IMAGES.some(image => image.url === value), "Choose a valid library image"), z.string().regex(/^\/api\/images\/[a-f0-9-]{36}\.webp$/)]);
const validDate = z.string().min(1, "Date is required").refine(value => Number.isFinite(Date.parse(value)), "Enter a valid date");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, "Enter a valid phone number (10-15 digits)")
    .optional()
    .or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100),
  role: z
    .enum([UserRole.COUPLE, UserRole.EVENT_ORGANIZER, UserRole.PLANNER])
    .default(UserRole.COUPLE),
  businessName: z.string().trim().max(160).optional(),
  whatsappConsent: z.boolean().default(false)
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1, "Password is required")
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/)
    .optional()
    .or(z.literal("")),
  preferredLanguage: z.enum(["en", "hi"]).optional(),
  whatsappConsent: z.boolean().optional(),
  privacyHideAmounts: z.boolean().optional(),
  privacyHideGuestNames: z.boolean().optional(),
  businessName: z.string().trim().max(160).optional().nullable(),
  businessLogoUrl: webUrl.optional().nullable().or(z.literal(""))
});

export const createEventSchema = z.object({
  eventType: z.nativeEnum(EventType).default(EventType.WEDDING),
  title: z.string().trim().min(3, "Event title is required").max(180),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(140)
    .regex(/^[a-z0-9-]+$/, "URL slug may only contain lowercase letters, numbers, and hyphens")
    .optional(),
  brideName: z.string().trim().max(120).optional().nullable(),
  groomName: z.string().trim().max(120).optional().nullable(),
  eventDate: validDate,
  eventTime: z.string().trim().max(40).optional().nullable(),
  location: z.string().trim().max(255).default(""),
  city: z.string().trim().max(120).optional().nullable(),
  googleMapsUrl: webUrl.optional().nullable().or(z.literal("")),
  coverImage: imageUrl.optional().nullable().or(z.literal("")),
  couplePhoto1: imageUrl.optional().nullable().or(z.literal("")),
  couplePhoto2: imageUrl.optional().nullable().or(z.literal("")),
  welcomeMessage: z.string().trim().max(2000).optional().nullable(),
  themeId: z.string().cuid().optional().nullable(),
  visibility: z.nativeEnum(EventVisibility).default(EventVisibility.PUBLIC),
  accessCode: z.string().trim().min(4).max(32).optional().nullable(),
  whiteLabelName: z.string().trim().max(160).optional().nullable()
});

export const updateEventSchema = createEventSchema.partial();

export const createWishlistItemSchema = z.object({
  categoryId: z.string().min(1, "Category is required"),
  name: z.string().trim().min(2, "Product name is required").max(200),
  description: z.string().trim().max(2000).optional().nullable(),
  imageUrl: imageUrl.optional().nullable().or(z.literal("")),
  productUrl: webUrl.optional().nullable().or(z.literal("")),
  estimatedPrice: z.coerce.number().min(1, "Estimated price must be greater than 0").max(10000000),
  requiredQuantity: z.coerce.number().int().min(1).max(100).default(1),
  priority: z.nativeEnum(ItemPriority).default(ItemPriority.MEDIUM),
  purchasePreference: z.nativeEnum(PurchasePreference).default(PurchasePreference.ANY_STORE),
  allowGroupGifting: z.boolean().default(false),
  targetAmount: z.coerce.number().min(100).max(10000000).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable()
});

export const createEventWithWishlistSchema = createEventSchema.extend({
  wishlistItems: z.array(createWishlistItemSchema).max(500).default([])
});

export const updateWishlistItemSchema = createWishlistItemSchema.partial().extend({
  status: z.nativeEnum(GiftStatus).optional()
});

export const reserveGiftSchema = z.object({
  wishlistItemId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(20).default(1),
  guestName: z.string().trim().min(2, "Your name is required").max(120),
  guestEmail: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
  guestPhone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, "Enter a valid 10-15 digit phone number")
    .optional()
    .or(z.literal("")),
  isAnonymous: z.boolean().default(false),
  personalWish: z.string().trim().max(1000).optional().or(z.literal("")),
  whatsappConsent: z.boolean().default(false)
});

export const updateReservationSchema = z.object({
  reservationCode: z.string().trim().min(3),
  action: z.enum(["MARK_PURCHASED", "CANCEL"]),
  purchaseProofUrl: webUrl.optional().nullable().or(z.literal(""))
});

export const createContributionOrderSchema = z.object({
  wishlistItemId: z.string().min(1),
  amount: z.coerce.number().min(100, "Minimum contribution is ₹100").max(500000),
  contributorName: z.string().trim().min(2, "Your name is required").max(120),
  contributorEmail: z.string().trim().email("Valid email required").optional().or(z.literal("")),
  contributorPhone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/)
    .optional()
    .or(z.literal("")),
  isAnonymous: z.boolean().default(false),
  message: z.string().trim().max(600).optional().or(z.literal("")),
  idempotencyKey: z.string().min(8).max(120)
});

export const verifyPaymentSchema = z.object({
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1)
});

export const invitationUpsertSchema = z.object({
  templateKey: z.enum(["royal-ivory", "marigold-heritage", "minimal-lotus"]).default("royal-ivory"),
  headline: z.string().trim().min(4).max(200),
  subheadline: z.string().trim().max(240).optional().nullable(),
  storyText: z.string().trim().max(2500).optional().nullable(),
  dressCode: z.string().trim().max(160).optional().nullable(),
  venueName: z.string().trim().min(2).max(180),
  venueAddress: z.string().trim().min(4).max(300),
  googleMapsUrl: webUrl.optional().nullable().or(z.literal("")),
  rsvpDeadline: validDate.optional().nullable().or(z.literal("")),
  showOptionalWishlist: z.boolean().default(true),
  wishlistNote: z.string().trim().max(500).optional().nullable(),
  isPublished: z.boolean().default(true),
  scheduleJson: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(100),
        date: z.string().trim().min(1).max(60),
        time: z.string().trim().min(1).max(60),
        venue: z.string().trim().min(1).max(140)
      })
    )
    .min(1)
});

export const rsvpCreateSchema = z.object({
  guestName: z.string().trim().min(2, "Guest name is required").max(120),
  guestEmail: z.string().trim().email().optional().or(z.literal("")),
  guestPhone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/)
    .optional()
    .or(z.literal("")),
  attendanceStatus: z.nativeEnum(RSVPStatus).default(RSVPStatus.ATTENDING),
  guestCount: z.coerce.number().int().min(1).max(20).default(1),
  attendingFunctions: z.array(z.string()).optional().default([]),
  dietaryNotes: z.string().trim().max(255).optional().or(z.literal("")),
  message: z.string().trim().max(1000).optional().or(z.literal(""))
});

export const guestWishCreateSchema = z.object({
  authorName: z.string().trim().min(2).max(120),
  message: z.string().trim().min(2, "Please write a short wish").max(1000),
  isAnonymous: z.boolean().default(false)
});

export const thankYouSchema = z.object({
  wishId: z.string().min(1),
  thankYouMessage: z.string().trim().min(3).max(1000),
  sendViaWhatsApp: z.boolean().default(false),
  recipientPhone: z.string().trim().optional()
});

export const aiWishlistGeneratorSchema = z.object({
  eventId: z.string().min(1),
  weddingBudget: z.enum(["UNDER_50K", "50K_2L", "2L_5L", "ABOVE_5L"]),
  homeSetupStatus: z.enum(["STARTING_FROM_SCRATCH", "UPGRADING_EXISTING", "MINIMAL_COMPACT"]),
  existingItems: z.array(z.string()).default([]),
  lifestyle: z.array(z.string()).min(1, "Select at least one lifestyle trait"),
  personalInterests: z.string().trim().max(400).optional().default(""),
  preferredBrands: z.string().trim().max(300).optional().default(""),
  preferredCategories: z.array(z.string()).min(1, "Select at least one category")
});

export const aiGuestAssistantSchema = z.object({
  eventId: z.string().min(1),
  query: z.string().trim().min(2).max(600),
  language: z.enum(["en", "hi"]).default("en"),
  budgetInr: z.coerce.number().min(100).max(1000000).optional()
});

export const adminPlanUpdateSchema = z.object({
  id: z.string().min(1),
  priceInr: z.coerce.number().min(0).max(500000),
  maxEvents: z.coerce.number().int().min(1).max(10000),
  maxWishlistItems: z.coerce.number().int().min(1).max(50000),
  isActive: z.boolean(),
  features: z.record(z.boolean())
});

export const adminCategorySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  icon: z.string().trim().max(64).optional().default("Gift"),
  description: z.string().trim().max(400).optional().default("")
});

export const adminAffiliateSchema = z.object({
  storeName: z.string().trim().min(2).max(120),
  programName: z.string().trim().min(2).max(120),
  baseDomain: z.string().trim().min(3).max(191),
  trackingTag: z.string().trim().min(1).max(120),
  affiliateCode: z.string().trim().min(1).max(160),
  commissionRatePct: z.coerce.number().min(0).max(50),
  isActive: z.boolean().default(true)
});
