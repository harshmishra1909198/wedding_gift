import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { EventType } from "@prisma/client";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(num);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const EVENT_TYPE_TO_SEGMENT: Record<EventType, string> = {
  WEDDING: "wedding",
  ENGAGEMENT: "engagement",
  BIRTHDAY: "birthday",
  ANNIVERSARY: "anniversary",
  BABY_SHOWER: "baby-shower",
  HOUSEWARMING: "housewarming",
  CORPORATE: "corporate",
  CUSTOM: "custom"
};

const SEGMENT_TO_EVENT_TYPE: Record<string, EventType> = {
  wedding: EventType.WEDDING,
  engagement: EventType.ENGAGEMENT,
  birthday: EventType.BIRTHDAY,
  anniversary: EventType.ANNIVERSARY,
  "baby-shower": EventType.BABY_SHOWER,
  housewarming: EventType.HOUSEWARMING,
  corporate: EventType.CORPORATE,
  custom: EventType.CUSTOM
};

export function eventTypeToSegment(type: EventType): string {
  return EVENT_TYPE_TO_SEGMENT[type] ?? "wedding";
}

export function segmentToEventType(segment: string): EventType | null {
  return SEGMENT_TO_EVENT_TYPE[segment.toLowerCase()] ?? null;
}

export function getPublicEventPath(eventType: EventType, slug: string): string {
  return `/${eventTypeToSegment(eventType)}/${slug}`;
}

export const BUDGET_RANGES = [
  { id: "ALL", label: "All Budgets", min: 0, max: Number.POSITIVE_INFINITY },
  { id: "UNDER_500", label: "Under ₹500", min: 0, max: 499.99 },
  { id: "500_1000", label: "₹500–₹1,000", min: 500, max: 1000 },
  { id: "1000_2500", label: "₹1,000–₹2,500", min: 1000, max: 2500 },
  { id: "2500_5000", label: "₹2,500–₹5,000", min: 2500, max: 5000 },
  { id: "5000_10000", label: "₹5,000–₹10,000", min: 5000, max: 10000 },
  { id: "ABOVE_10000", label: "Above ₹10,000", min: 10000.01, max: Number.POSITIVE_INFINITY }
] as const;

export type BudgetRangeId = (typeof BUDGET_RANGES)[number]["id"];

export function matchesBudgetRange(price: number, rangeId: string): boolean {
  const found = BUDGET_RANGES.find((r) => r.id === rangeId);
  if (!found || found.id === "ALL") return true;
  return price >= found.min && price <= found.max;
}

export function buildWhatsAppShareUrl(message: string, phoneNumber?: string): string {
  const encoded = encodeURIComponent(message);
  if (phoneNumber) {
    const cleaned = phoneNumber.replace(/[^0-9]/g, "");
    return `https://wa.me/${cleaned}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export function decorateAffiliateUrl(
  rawUrl: string | null | undefined,
  affiliateLinks: Array<{ baseDomain: string; trackingTag: string; affiliateCode: string; isActive: boolean }>
): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    const match = affiliateLinks.find(
      (a) => a.isActive && (parsed.hostname.toLowerCase() === a.baseDomain.toLowerCase() || parsed.hostname.toLowerCase().endsWith(`.${a.baseDomain.toLowerCase()}`))
    );
    if (match && !parsed.searchParams.has(match.trackingTag)) {
      parsed.searchParams.set(match.trackingTag, match.affiliateCode);
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

export function getCountdownParts(targetDate: Date | string) {
  const target = new Date(targetDate).getTime();
  const now = Date.now();
  const diff = Math.max(0, target - now);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  return { days, hours, minutes, isPast: target <= now };
}

export function formatEventTime(value?: string | null): string {
  if (!value) return "";
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return value;
  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]} ${hour < 12 ? "AM" : "PM"}`;
}
