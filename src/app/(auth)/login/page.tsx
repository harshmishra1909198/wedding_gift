"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Gift, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false
      });

      if (res?.error) {
        setError("Invalid email or password. Please verify your credentials.");
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="indian-pattern-bg flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md shadow-card">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-burgundy-600 text-gold-400">
            <Gift className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl">Welcome back to GiftSetu AI</CardTitle>
          <CardDescription>
            Sign in to manage your wedding wishlist, invitations, and thank-you notes.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                required
                placeholder="aman.priya@giftsetu.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Sign In
            </Button>
          </form>

          {process.env.NODE_ENV !== "production" && (
          <div className="mt-5 rounded-xl border border-ivory-300 bg-ivory-100 p-3 text-xs text-muted-foreground">
            <p className="font-semibold text-burgundy-800">Seeded Demo Accounts:</p>
            <p className="mt-1">Couple: aman.priya@giftsetu.com / Couple@123456</p>
            <p>Planner: planner@giftsetu.com / Planner@123456</p>
            <p>Admin: admin@giftsetu.com / Admin@123456</p>
          </div>
          )}

          <p className="mt-5 text-center text-xs text-muted-foreground">
            New to GiftSetu AI?{" "}
            <Link href="/register" className="font-semibold text-burgundy-600 hover:underline">
              Create your free account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
