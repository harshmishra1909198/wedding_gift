"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Sparkles, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"COUPLE" | "EVENT_ORGANIZER" | "PLANNER">("COUPLE");
  const [businessName, setBusinessName] = useState("");
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          password,
          role,
          businessName: role === "PLANNER" ? businessName : undefined,
          whatsappConsent
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
        setLoading(false);
        return;
      }

      await signIn("credentials", { email, password, redirect: false });
      router.push(role === "PLANNER" ? "/planner" : "/events/new");
      router.refresh();
    } catch {
      setError("Network error while creating your account.");
      setLoading(false);
    }
  };

  return (
    <div className="indian-pattern-bg flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-lg shadow-card">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-burgundy-600 text-gold-400">
            <Sparkles className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl">Create Your BookMyTohfa Account</CardTitle>
          <CardDescription>
            Start with our Free Plan—create your smart wishlist & QR link in minutes.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Full Name / Couple Names</Label>
                <Input
                  id="name"
                  required
                  placeholder="Riya & Kabir"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="role">Account Type</Label>
                <Select
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as "COUPLE" | "EVENT_ORGANIZER" | "PLANNER")}
                >
                  <option value="COUPLE">Bride / Groom / Couple</option>
                  <option value="EVENT_ORGANIZER">Family / Event Host</option>
                  <option value="PLANNER">Wedding Planner / Agency</option>
                </Select>
              </div>
            </div>

            {role === "PLANNER" && (
              <div className="space-y-1.5">
                <Label htmlFor="businessName">Agency / Business Name</Label>
                <Input
                  id="businessName"
                  required
                  placeholder="Royal Vows Weddings"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                />
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">WhatsApp Number (Optional)</Label>
                <Input
                  id="phone"
                  placeholder="+919876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password (min 8 characters)</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={8}
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={whatsappConsent}
                onChange={(e) => setWhatsappConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-ivory-300 text-burgundy-600 focus:ring-burgundy-600"
              />
              <span>
                I consent to receiving gift reservation alerts and RSVP notifications via WhatsApp
                (when enabled).
              </span>
            </label>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Create Account
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-burgundy-600 hover:underline">
              Sign in here
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
