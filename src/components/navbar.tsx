"use client";

import Link from "next/link";
import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { Menu, X, Gift, Sparkles, LayoutDashboard, ShieldCheck, Briefcase, Settings, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const role = session?.user?.role;

  return (
    <header className="sticky top-0 z-40 border-b border-ivory-300/80 bg-ivory-50/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-burgundy-600 text-gold-400 shadow-soft">
            <Gift className="h-5 w-5" />
          </div>
          <div>
            <span className="font-serif text-lg font-bold tracking-tight text-burgundy-800">
              GiftSetu <span className="text-gold-600">AI</span>
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 text-sm font-medium text-burgundy-700 md:flex">
          <Link href="/wedding/aman-priya" className="hover:text-burgundy-900 transition-colors">
            Live Demo Wishlist
          </Link>
          <Link href="/pricing" className="hover:text-burgundy-900 transition-colors">
            Pricing
          </Link>
          {session && (
            <>
              <Link href="/dashboard" className="flex items-center gap-1.5 hover:text-burgundy-900">
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </Link>
              {(role === "PLANNER" || role === "SUPER_ADMIN") && (
                <Link href="/planner" className="flex items-center gap-1.5 hover:text-burgundy-900">
                  <Briefcase className="h-4 w-4" /> Planner
                </Link>
              )}
              {role === "SUPER_ADMIN" && (
                <Link href="/admin" className="flex items-center gap-1.5 hover:text-burgundy-900">
                  <ShieldCheck className="h-4 w-4" /> Admin
                </Link>
              )}
            </>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {session ? (
            <>
              <Link href="/events/new">
                <Button size="sm" variant="outline">
                  <Sparkles className="h-4 w-4 text-gold-600" />
                  New Event
                </Button>
              </Link>
              <Link href="/settings">
                <Button size="icon" variant="ghost" aria-label="Account Settings">
                  <Settings className="h-4 w-4" />
                </Button>
              </Link>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => signOut({ callbackUrl: "/" })}
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button size="sm" variant="ghost">
                  Sign In
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Create Wishlist</Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-xl p-2 text-burgundy-700 hover:bg-ivory-200 md:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-ivory-300 bg-ivory-50 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm font-medium text-burgundy-800">
            <Link href="/wedding/aman-priya" onClick={() => setMobileOpen(false)}>
              Live Demo Wishlist
            </Link>
            <Link href="/pricing" onClick={() => setMobileOpen(false)}>
              Pricing
            </Link>
            {session ? (
              <>
                <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
                  Couple Dashboard
                </Link>
                <Link href="/events/new" onClick={() => setMobileOpen(false)}>
                  Create New Event
                </Link>
                {(role === "PLANNER" || role === "SUPER_ADMIN") && (
                  <Link href="/planner" onClick={() => setMobileOpen(false)}>
                    Wedding Planner Hub
                  </Link>
                )}
                {role === "SUPER_ADMIN" && (
                  <Link href="/admin" onClick={() => setMobileOpen(false)}>
                    Super Admin
                  </Link>
                )}
                <Link href="/settings" onClick={() => setMobileOpen(false)}>
                  Account Settings
                </Link>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => signOut({ callbackUrl: "/" })}
                >
                  Sign Out
                </Button>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link href="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Sign In
                  </Button>
                </Link>
                <Link href="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">Get Started</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
