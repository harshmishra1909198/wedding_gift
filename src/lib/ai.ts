import OpenAI from "openai";
import { GiftStatus } from "@prisma/client";
import { getFeatureFlags } from "@/lib/feature-flags";
import { formatINR } from "@/lib/utils";

export interface WishlistSuggestion {
  name: string;
  categorySlug: string;
  description: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  estimatedBudgetBand: string;
  allowGroupGifting: boolean;
  reason: string;
  // Strictly null — AI must never fabricate real-time store prices or external URLs
  verifiedPrice: null;
  verifiedProductUrl: null;
}

export interface WishlistGeneratorInput {
  weddingBudget: "UNDER_50K" | "50K_2L" | "2L_5L" | "ABOVE_5L";
  homeSetupStatus: "STARTING_FROM_SCRATCH" | "UPGRADING_EXISTING" | "MINIMAL_COMPACT";
  existingItems: string[];
  lifestyle: string[];
  personalInterests: string;
  preferredBrands: string;
  preferredCategories: string[];
}

const CURATED_TEMPLATES: Array<
  WishlistSuggestion & { tags: string[]; budgetMinTier: number }
> = [
  {
    name: "Digital Air Fryer (4L–5L)",
    categorySlug: "kitchen-appliances",
    description: "Healthy everyday cooking appliance for quick Indian snacks and roasted meals.",
    priority: "HIGH",
    estimatedBudgetBand: "₹4,000 – ₹8,000 (verify exact store price before publishing)",
    allowGroupGifting: false,
    reason: "Ideal for busy couples setting up a modern, low-oil kitchen.",
    verifiedPrice: null,
    verifiedProductUrl: null,
    tags: ["cooking", "healthy", "homebody", "modern"],
    budgetMinTier: 1
  },
  {
    name: "Heavy-Duty 750W–1000W Mixer Grinder",
    categorySlug: "kitchen-appliances",
    description: "Essential Indian kitchen appliance for chutneys, masalas, and batters.",
    priority: "HIGH",
    estimatedBudgetBand: "₹5,000 – ₹9,000 (verify exact store price before publishing)",
    allowGroupGifting: false,
    reason: "Core everyday utility that prevents duplicate small kitchen gadgets.",
    verifiedPrice: null,
    verifiedProductUrl: null,
    tags: ["cooking", "traditional", "homebody"],
    budgetMinTier: 1
  },
  {
    name: "Convertible Double-Door Refrigerator",
    categorySlug: "home-appliances",
    description: "Energy-efficient frost-free refrigerator suitable for a new household.",
    priority: "HIGH",
    estimatedBudgetBand: "₹25,000 – ₹40,000 (recommended for group gifting)",
    allowGroupGifting: true,
    reason: "Big-ticket home essential where multiple relatives/friends can pool contributions.",
    verifiedPrice: null,
    verifiedProductUrl: null,
    tags: ["cooking", "starting", "hosting"],
    budgetMinTier: 2
  },
  {
    name: "Cordless Stick Vacuum Cleaner",
    categorySlug: "home-appliances",
    description: "Lightweight cordless vacuum for effortless daily apartment upkeep.",
    priority: "MEDIUM",
    estimatedBudgetBand: "₹15,000 – ₹32,000 (recommended for group gifting)",
    allowGroupGifting: true,
    reason: "Time-saving home care appliance for working couples.",
    verifiedPrice: null,
    verifiedProductUrl: null,
    tags: ["tech", "modern", "minimal"],
    budgetMinTier: 2
  },
  {
    name: "4K Smart TV or Compact Soundbar",
    categorySlug: "electronics",
    description: "Living room entertainment setup for weekend movie nights.",
    priority: "MEDIUM",
    estimatedBudgetBand: "₹15,000 – ₹45,000 (recommended for group gifting)",
    allowGroupGifting: true,
    reason: "Great group gift from college friends or office colleagues.",
    verifiedPrice: null,
    verifiedProductUrl: null,
    tags: ["tech", "hosting", "entertainment"],
    budgetMinTier: 2
  },
  {
    name: "Solid Wood 4-Seater Dining Table",
    categorySlug: "furniture",
    description: "Warm natural wood dining table for hosting family dinners.",
    priority: "HIGH",
    estimatedBudgetBand: "₹18,000 – ₹35,000 (recommended for group gifting)",
    allowGroupGifting: true,
    reason: "Centerpiece furniture piece for couples starting a home from scratch.",
    verifiedPrice: null,
    verifiedProductUrl: null,
    tags: ["hosting", "starting", "minimal"],
    budgetMinTier: 2
  },
  {
    name: "18-Piece Bone China or Stoneware Dinner Set",
    categorySlug: "dining-tableware",
    description: "Coordinated plates, katoris, and serving bowls for entertaining.",
    priority: "MEDIUM",
    estimatedBudgetBand: "₹2,500 – ₹6,000 (verify exact store price before publishing)",
    allowGroupGifting: false,
    reason: "Classic, affordable wedding gift guests love picking in the ₹2.5k–₹5k bracket.",
    verifiedPrice: null,
    verifiedProductUrl: null,
    tags: ["hosting", "traditional", "modern"],
    budgetMinTier: 1
  },
  {
    name: "Handcrafted Brass Urli & Festive Lamp Set",
    categorySlug: "home-decoration",
    description: "Timeless Indian brass entryway decor for Diwali and housewarmings.",
    priority: "LOW",
    estimatedBudgetBand: "₹800 – ₹2,500 (verify exact store price before publishing)",
    allowGroupGifting: false,
    reason: "Gives extended family a meaningful, budget-friendly cultural keepsake.",
    verifiedPrice: null,
    verifiedProductUrl: null,
    tags: ["traditional", "decor"],
    budgetMinTier: 1
  },
  {
    name: "Boutique Resort Weekend Stay Voucher",
    categorySlug: "travel-experiences",
    description: "Relaxing weekend getaway experience after wedding festivities.",
    priority: "LOW",
    estimatedBudgetBand: "₹10,000 – ₹25,000 (recommended for group gifting)",
    allowGroupGifting: true,
    reason: "Ideal for couples who prefer travel memories over physical clutter.",
    verifiedPrice: null,
    verifiedProductUrl: null,
    tags: ["travel", "minimal"],
    budgetMinTier: 2
  },
  {
    name: "Monogrammed Cotton Bedding & Bath Linen Set",
    categorySlug: "personalized-gifts",
    description: "Breathable 400+ TC cotton bedsheet and plush towel set.",
    priority: "MEDIUM",
    estimatedBudgetBand: "₹1,800 – ₹4,500 (verify exact store price before publishing)",
    allowGroupGifting: false,
    reason: "Thoughtful, practical personalized keepsake for the couple's bedroom.",
    verifiedPrice: null,
    verifiedProductUrl: null,
    tags: ["homebody", "minimal", "modern"],
    budgetMinTier: 1
  }
];

export async function generateWishlistSuggestions(input: WishlistGeneratorInput): Promise<{
  provider: "OPENAI" | "DETERMINISTIC_FALLBACK";
  suggestions: WishlistSuggestion[];
  disclaimer: string;
}> {
  const flags = getFeatureFlags();
  const disclaimer =
    "GiftSetu AI never generates fake product prices or unverified purchase links. Please attach your preferred store URL and exact price before publishing items.";

  if (flags.openAI) {
    try {
      const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      const completion = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are GiftSetu AI, an Indian wedding registry advisor. Recommend 6 to 8 practical, culturally relevant gifts based on the couple's home needs and lifestyle. CRITICAL RULE: Do NOT fabricate exact prices or store URLs. Always set verifiedPrice to null and verifiedProductUrl to null, and only provide an approximate estimatedBudgetBand string in INR. Exclude items the couple already owns. Return JSON: { suggestions: [{ name, categorySlug, description, priority ('HIGH'|'MEDIUM'|'LOW'), estimatedBudgetBand, allowGroupGifting (boolean), reason, verifiedPrice: null, verifiedProductUrl: null }] }. Allowed categorySlug values: kitchen-appliances, home-appliances, electronics, furniture, home-decoration, dining-tableware, travel-experiences, personalized-gifts."
          },
          {
            role: "user",
            content: JSON.stringify(input)
          }
        ],
        temperature: 0.6
      });

      const raw = completion.choices[0]?.message?.content;
      if (raw) {
        const parsed = JSON.parse(raw) as { suggestions?: WishlistSuggestion[] };
        if (Array.isArray(parsed.suggestions) && parsed.suggestions.length > 0) {
          const sanitized = parsed.suggestions.map((s) => ({
            ...s,
            verifiedPrice: null,
            verifiedProductUrl: null
          }));
          return { provider: "OPENAI", suggestions: sanitized, disclaimer };
        }
      }
    } catch (error) {
      console.warn("OpenAI wishlist generator failed, falling back to curated engine:", error);
    }
  }

  // Deterministic smart curator fallback
  const existingLower = input.existingItems.map((e) => e.toLowerCase());
  const selectedCats = new Set(input.preferredCategories);

  const filtered = CURATED_TEMPLATES.filter((tpl) => {
    const matchesExisting = existingLower.some(
      (owned) => tpl.name.toLowerCase().includes(owned) || tpl.categorySlug.includes(owned)
    );
    if (matchesExisting) return false;
    if (selectedCats.size > 0 && !selectedCats.has(tpl.categorySlug)) {
      return tpl.priority === "HIGH";
    }
    return true;
  }).slice(0, 7);

  const finalSuggestions: WishlistSuggestion[] = (
    filtered.length >= 3 ? filtered : CURATED_TEMPLATES.slice(0, 6)
  ).map(({ tags: _tags, budgetMinTier: _tier, ...rest }) => rest);

  return {
    provider: "DETERMINISTIC_FALLBACK",
    suggestions: finalSuggestions,
    disclaimer
  };
}

export interface GuestAssistantWishlistItem {
  id: string;
  name: string;
  description: string | null;
  categoryName: string;
  estimatedPrice: number;
  status: GiftStatus;
  requiredQuantity: number;
  reservedQuantity: number;
  purchasedQuantity: number;
  allowGroupGifting: boolean;
  targetAmount: number | null;
  collectedAmount: number;
  productUrl: string | null;
}

export interface GuestRecommendation {
  wishlistItemId: string;
  name: string;
  price: number;
  recommendationType: "DIRECT_RESERVE" | "GROUP_CONTRIBUTION";
  reason: string;
}

export function extractBudgetFromQuery(query: string): number | undefined {
  const cleaned = query.replace(/,/g, "");
  const match = cleaned.match(/(?:₹|rs\.?|inr|budget|around|under|within)?\s*(\d{3,6})/i);
  if (!match) return undefined;
  const val = Number(match[1]);
  return Number.isFinite(val) && val >= 100 ? val : undefined;
}

export function filterEligibleWishlistItems(items: GuestAssistantWishlistItem[]) {
  return items.filter((item) => {
    const remainingQty = item.requiredQuantity - item.reservedQuantity - item.purchasedQuantity;
    if (item.status === GiftStatus.PURCHASED || item.status === GiftStatus.RECEIVED) return false;
    if (item.status === GiftStatus.FULLY_FUNDED) return false;
    if (item.status === GiftStatus.RESERVED && remainingQty <= 0) return false;
    return remainingQty > 0 || (item.allowGroupGifting && item.collectedAmount < (item.targetAmount ?? item.estimatedPrice));
  });
}

export async function runGuestGiftAssistant(params: {
  eventTitle: string;
  query: string;
  language: "en" | "hi";
  budgetInr?: number;
  groupGiftingEnabled: boolean;
  items: GuestAssistantWishlistItem[];
}): Promise<{
  reply: string;
  recommendations: GuestRecommendation[];
  detectedBudgetInr: number | null;
  provider: "OPENAI" | "DETERMINISTIC_FALLBACK";
}> {
  const budget = params.budgetInr ?? extractBudgetFromQuery(params.query);
  const eligible = filterEligibleWishlistItems(params.items);

  if (eligible.length === 0) {
    return {
      reply:
        params.language === "hi"
          ? "इस समय विशलिस्ट के सभी उपलब्ध उपहार पहले ही आरक्षित या खरीदे जा चुके हैं। आप कपल को अपनी शुभकामनाएं भेज सकते हैं!"
          : "All available gifts on this wishlist have already been reserved or funded! You can still send the couple a heartfelt wedding wish.",
      recommendations: [],
      detectedBudgetInr: budget ?? null,
      provider: "DETERMINISTIC_FALLBACK"
    };
  }

  const directMatches = budget
    ? eligible
        .filter((i) => i.estimatedPrice <= budget && !i.allowGroupGifting)
        .sort((a, b) => b.estimatedPrice - a.estimatedPrice)
    : eligible.filter((i) => !i.allowGroupGifting);

  const groupMatches = params.groupGiftingEnabled
    ? eligible.filter((i) => {
        const remaining = Math.max(0, (i.targetAmount ?? i.estimatedPrice) - i.collectedAmount);
        return i.allowGroupGifting && remaining > 0 && (!budget || budget >= 500);
      })
    : [];

  const flags = getFeatureFlags();
  if (flags.openAI) {
    try {
      const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      const completion = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `You are GiftSetu AI Guest Gift Assistant for "${params.eventTitle}". Respond in ${
              params.language === "hi" ? "Hindi (Devanagari)" : "English"
            }. ONLY recommend items from the provided availableItems JSON. NEVER invent products, prices, or URLs. Explain why each gift fits the guest's budget and suggest group contributions for higher-value items when allowGroupGifting is true. Return JSON: { reply: string, recommendations: [{ wishlistItemId, name, price, recommendationType: 'DIRECT_RESERVE'|'GROUP_CONTRIBUTION', reason }] }.`
          },
          {
            role: "user",
            content: JSON.stringify({
              guestQuery: params.query,
              budgetInr: budget ?? null,
              groupGiftingEnabled: params.groupGiftingEnabled,
              availableItems: eligible
            })
          }
        ],
        temperature: 0.4
      });

      const raw = completion.choices[0]?.message?.content;
      if (raw) {
        const parsed = JSON.parse(raw) as {
          reply?: string;
          recommendations?: GuestRecommendation[];
        };
        const validIds = new Set(eligible.map((e) => e.id));
        const safeRecs = (parsed.recommendations ?? []).filter((r) =>
          validIds.has(r.wishlistItemId)
        );
        if (parsed.reply) {
          return {
            reply: parsed.reply,
            recommendations: safeRecs,
            detectedBudgetInr: budget ?? null,
            provider: "OPENAI"
          };
        }
      }
    } catch (error) {
      console.warn("OpenAI guest assistant failed, using deterministic matcher:", error);
    }
  }

  // Deterministic bilingual assistant
  const chosenDirect = directMatches.slice(0, 3);
  const chosenGroup = groupMatches.slice(0, 2);

  const recommendations: GuestRecommendation[] = [
    ...chosenDirect.map((item) => ({
      wishlistItemId: item.id,
      name: item.name,
      price: item.estimatedPrice,
      recommendationType: "DIRECT_RESERVE" as const,
      reason:
        params.language === "hi"
          ? `${formatINR(item.estimatedPrice)} की कीमत में यह एक उपयोगी और अनारक्षित उपहार है (${item.categoryName})।`
          : `At ${formatINR(item.estimatedPrice)}, this ${item.categoryName.toLowerCase()} essential fits your budget and has not been reserved by anyone yet.`
    })),
    ...chosenGroup.map((item) => {
      const remaining = Math.max(0, (item.targetAmount ?? item.estimatedPrice) - item.collectedAmount);
      return {
        wishlistItemId: item.id,
        name: item.name,
        price: item.estimatedPrice,
        recommendationType: "GROUP_CONTRIBUTION" as const,
        reason:
          params.language === "hi"
            ? `आप इसमें अपने बजट (${budget ? formatINR(budget) : "₹500+"}) के अनुसार समूह योगदान (Group Contribution) कर सकते हैं — अभी ${formatINR(remaining)} शेष हैं।`
            : `You can contribute ${budget ? formatINR(Math.min(budget, remaining)) : "any amount"} toward this big-ticket gift (${formatINR(remaining)} remaining).`
      };
    })
  ];

  let reply: string;
  if (recommendations.length === 0 && budget) {
    const closest = [...eligible].sort(
      (a, b) => Math.abs(a.estimatedPrice - budget) - Math.abs(b.estimatedPrice - budget)
    )[0];
    if (closest) {
      recommendations.push({
        wishlistItemId: closest.id,
        name: closest.name,
        price: closest.estimatedPrice,
        recommendationType: closest.allowGroupGifting && params.groupGiftingEnabled ? "GROUP_CONTRIBUTION" : "DIRECT_RESERVE",
        reason:
          params.language === "hi"
            ? `आपके ${formatINR(budget)} बजट के सबसे करीब उपलब्ध विकल्प (${formatINR(closest.estimatedPrice)})।`
            : `Closest available option to your ${formatINR(budget)} budget (${formatINR(closest.estimatedPrice)}).`
      });
    }
  }

  if (params.language === "hi") {
    reply = budget
      ? `आपके ${formatINR(budget)} बजट के अनुसार मैंने केवल वे उपलब्ध उपहार चुने हैं जिन्हें अभी तक किसी ने आरक्षित या खरीदा नहीं है। नीचे दिए गए विकल्पों में से आप सीधे रिजर्व या योगदान कर सकते हैं:`
      : `यहाँ कपल की विशलिस्ट से सबसे उपयोगी और उपलब्ध उपहारों के सुझाव दिए गए हैं:`;
  } else {
    reply = budget
      ? `Based on your ${formatINR(budget)} budget, here are available gifts from ${params.eventTitle}'s wishlist that nobody else has reserved or purchased yet:`
      : `Here are the best unreserved gifts currently available on ${params.eventTitle}'s wishlist:`;
  }

  return {
    reply,
    recommendations,
    detectedBudgetInr: budget ?? null,
    provider: "DETERMINISTIC_FALLBACK"
  };
}
