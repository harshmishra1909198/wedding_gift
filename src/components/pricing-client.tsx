"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Check, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) => {
          const isPopular = plan.code === "PRO";
          return (
            <Card
              key={plan.id}
              className={`flex flex-col justify-between ${
                isPopular ? "border-2 border-burgundy-600 shadow-card" : ""
              }`}
            >
              <div>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{plan.name}</CardTitle>
                    {isPopular && <Badge variant="gold">Most Popular</Badge>}
                  </div>
                  <CardDescription className="min-h-[42px]">{plan.description}</CardDescription>
                  <div className="pt-3">
                    <span className="font-serif text-3xl font-bold text-burgundy-800">
                      {plan.priceInr === 0 ? "Free" : formatINR(plan.priceInr)}
                    </span>
                    {plan.priceInr > 0 && (
                      <span className="ml-1 text-xs text-muted-foreground">
                        / {plan.billingInterval === "MONTHLY" ? "month" : "event"}
                      </span>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-2.5 text-xs">
                  <div className="flex items-center gap-2 font-medium text-burgundy-800">
                    <Check className="h-4 w-4 text-emerald-600" />
                    Up to {plan.maxEvents} event(s)
                  </div>
                  <div className="flex items-center gap-2 font-medium text-burgundy-800">
                    <Check className="h-4 w-4 text-emerald-600" />
                    Up to {plan.maxWishlistItems.toLocaleString("en-IN")} wishlist products
                  </div>
                  {Object.entries(FEATURE_LABELS).map(([key, label]) => {
                    const enabled = Boolean(plan.features?.[key]);
                    if (!enabled) return null;
                    return (
                      <div key={key} className="flex items-center gap-2 text-burgundy-700">
                        <Check className="h-4 w-4 text-emerald-600" />
                        <span>{label}</span>
                      </div>
                    );
                  })}
                </CardContent>
              </div>

              <CardFooter>
                <Button
                  className="w-full"
                  variant={isPopular ? "default" : "outline"}
                  disabled={loadingCode === plan.code || plan.priceInr > 0}
                  onClick={() => handleSelectPlan(plan.code)}
                >
                  {loadingCode === plan.code ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  {plan.priceInr > 0 ? "Coming soon" : session ? `Select ${plan.name}` : "Get Started"}
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
