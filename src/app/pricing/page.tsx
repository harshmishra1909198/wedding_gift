import { prisma } from "@/lib/prisma";
import { PricingClient, type PlanItem } from "@/components/pricing-client";

export const dynamic = "force-dynamic";

const FALLBACK_PLANS: PlanItem[] = [
  {
    id: "free",
    code: "FREE",
    name: "Free Plan",
    description: "One event, up to 20 wishlist products, shareable link & QR code.",
    priceInr: 0,
    billingInterval: "PER_EVENT",
    maxEvents: 1,
    maxWishlistItems: 20,
    features: { customUrl: false }
  },
  {
    id: "premium",
    code: "PREMIUM",
    name: "Premium Plan",
    description: "Unlimited wishlist products, digital invite, AI wishlist generator & analytics.",
    priceInr: 499,
    billingInterval: "PER_EVENT",
    maxEvents: 3,
    maxWishlistItems: 500,
    features: { aiWishlist: true, digitalInvitation: true, analytics: true, customUrl: true }
  },
  {
    id: "pro",
    code: "PRO",
    name: "Pro Plan",
    description: "All premium features + Bilingual AI Guest Assistant, WhatsApp & Group Gifting.",
    priceInr: 999,
    billingInterval: "PER_EVENT",
    maxEvents: 10,
    maxWishlistItems: 1000,
    features: {
      aiWishlist: true,
      aiGuestAssistant: true,
      digitalInvitation: true,
      groupGifting: true,
      whatsappNotifications: true,
      customUrl: true,
      analytics: true
    }
  },
  {
    id: "business",
    code: "BUSINESS",
    name: "Business Plan",
    description: "Wedding planner dashboard, multi-client events & white-label branding.",
    priceInr: 2499,
    billingInterval: "MONTHLY",
    maxEvents: 100,
    maxWishlistItems: 5000,
    features: {
      aiWishlist: true,
      aiGuestAssistant: true,
      digitalInvitation: true,
      groupGifting: true,
      whatsappNotifications: true,
      customUrl: true,
      whiteLabel: true,
      analytics: true
    }
  }
];

export default async function PricingPage() {
  let plans = FALLBACK_PLANS;
  try {
    const dbPlans = await prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" }
    });
    if (dbPlans.length > 0) {
      plans = dbPlans.map((p) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        description: p.description ?? "",
        priceInr: Number(p.priceInr),
        billingInterval: p.billingInterval,
        maxEvents: p.maxEvents,
        maxWishlistItems: p.maxWishlistItems,
        features: (p.features as Record<string, boolean>) ?? {}
      }));
    }
  } catch {
    // Fallback used when DB is offline during preview
  }

  return (
    <div className="indian-pattern-bg py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h1 className="font-serif text-3xl font-bold text-burgundy-800 sm:text-4xl">
            Transparent Plans for Every Celebration
          </h1>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            Start free with zero commissions on external store purchases. Paid plans are coming soon.
          </p>
        </div>
        <PricingClient plans={plans} />
      </div>
    </div>
  );
}
