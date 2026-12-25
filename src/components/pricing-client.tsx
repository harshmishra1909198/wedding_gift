"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";

export interface PlanItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  priceInr: number;
  billingInterval: string;
  maxEvents: number;
  maxWishlistItems: number;
  features: Record<string, boolean>;
}

const FEATURE_LABELS: Record<string, string> = {
  aiWishlist: "AI Wishlist Generator",
  aiGuestAssistant: "Bilingual AI Guest Assistant",
  digitalInvitation: "Digital Invitation & RSVP",
  groupGifting: "Group Gifting (when enabled)",
  whatsappNotifications: "WhatsApp Cloud Alerts",
  customUrl: "Custom Shareable URL",
  whiteLabel: "White-Label Planner Branding",
  analytics: "Guest & Gift Analytics"
};

export function PricingClient({ plans }: { plans: PlanItem[] }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [loadingCode, setLoadingCode] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSelectPlan = async (planCode: string) => {
    setError(null);
    setMessage(null);
    if (!session) {
      router.push("/register");
      return;
    }

    setLoadingCode(planCode);
    try {
      const res = await fetch("/api/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not activate plan");
      } else {
        setMessage(`Successfully activated ${planCode} plan on your account!`);
      }
    } catch {
      setError("Network error while activating plan.");
    } finally {
      setLoadingCode(null);
    }
  };

  return (
    <div className="space-y-6">
      {message && (
        <div className="mx-auto max-w-2xl rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid items-start gap-4 md:grid-cols-3">
        {plans.map((plan) => {
          const premium = plan.code === "PREMIUM";
          const wishlistLabel = plan.maxEvents === 0 ? "Unlimited wishlists" : plan.maxEvents === 1 ? "1 wishlist" : `${plan.maxEvents} wishlists`;
          return (
            <article key={plan.id} className={`rounded-3xl border p-6 shadow-soft sm:p-7 ${premium ? "border-[#0f5c5c] bg-[#0e5051] text-white" : "border-[#e8decd] bg-white text-[#1d272b]"}`}>
              <h2 className="font-serif text-2xl font-semibold">{plan.name.replace(/ Plan$/, "")}</h2>
              <p className="mt-5 text-5xl font-semibold tracking-tight tabular-nums">{formatINR(plan.priceInr)}</p>
              <p className={`mt-2 text-lg font-semibold ${premium ? "text-[#d9efec]" : "text-[#0f5c5c]"}`}>{wishlistLabel}</p>
              <div className={`my-5 border-t pt-4 text-sm ${premium ? "border-white/25" : "border-[#e8decd]"}`}>
                Up to {plan.maxWishlistItems.toLocaleString("en-IN")} products per wishlist
              </div>
                <Button
                  className={premium ? "w-full bg-white text-[#0f5050] disabled:opacity-90" : "w-full"}
                  variant={plan.priceInr === 0 ? "default" : "outline"}
                  disabled={loadingCode === plan.code || plan.priceInr > 0}
                  onClick={() => handleSelectPlan(plan.code)}
                >
                  {loadingCode === plan.code ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  {plan.priceInr > 0 ? "Coming soon" : session ? `Select ${plan.name}` : "Get Started"}
                </Button>
              {Object.keys(FEATURE_LABELS).some(key => plan.features?.[key]) && <details className="mt-4 text-sm">
                <summary className="cursor-pointer font-medium">Included features</summary>
                <ul className="mt-3 space-y-2">{Object.entries(FEATURE_LABELS).filter(([key]) => plan.features?.[key]).map(([key, label]) =>
                  <li key={key} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" />{label}</li>
                )}</ul>
              </details>}
            </article>
          );
        })}
      </div>
    </div>
  );
}
