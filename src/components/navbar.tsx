"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Menu, X, CalendarDays, Share2 } from "lucide-react";

export function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const onHome = pathname === "/";
  const guestMatch = pathname.match(/^\/(wedding|engagement|birthday|anniversary|baby-shower|housewarming|corporate|custom)\/[^/]+/);
  const guestPath = guestMatch?.[0];
  const role = session?.user?.role;
  const firstName = session?.user?.name?.trim().split(/\s+/)[0] || "Account";
  const initial = firstName.charAt(0).toLocaleUpperCase();
  const links = onHome ? [
    { href: "#how-it-works", label: "How it Works" },
    { href: "#stories", label: "Stories" },
    { href: "#faq", label: "FAQ" }
  ] : [
    { href: "/", label: "Home" },
    { href: "/pricing", label: "Pricing" }
  ];
  return <header className="sticky top-0 z-40 border-b border-ivory-300/80 bg-ivory-100/95 backdrop-blur-xl">
    <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
      <Link href="/" className="flex shrink-0 items-center gap-2.5" onClick={() => setOpen(false)}>
        <Image src="/bookmytohfa-logo.png" alt="BookMyTohfa" width={860} height={142} priority className="h-8 w-auto sm:h-9" />
      </Link>
      <nav className="hidden items-center gap-5 text-sm font-medium text-muted-foreground xl:flex" aria-label="Main navigation">
        {links.map(link => <Link key={link.href} href={link.href} className="hover:text-burgundy-600">{link.label}</Link>)}
        {session && pathname !== "/dashboard" && <Link href="/dashboard" className="hover:text-burgundy-600">Dashboard</Link>}
        {session && (role === "PLANNER" || role === "SUPER_ADMIN") && <Link href="/planner" className="hover:text-burgundy-600">Planner</Link>}
        {role === "SUPER_ADMIN" && <Link href="/admin" className="hover:text-burgundy-600">Admin</Link>}
      </nav>
      <div className="hidden items-center gap-2 xl:flex">
        {session ? <details className="group relative"><summary aria-label={`${firstName} account menu`} className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-full bg-burgundy-600 text-xs font-bold text-white shadow-soft [&::-webkit-details-marker]:hidden">{initial}</summary><div className="absolute right-0 top-full z-50 mt-2 min-w-40 rounded-xl border border-ivory-300 bg-white p-1.5 shadow-soft"><Link href="/dashboard" className="block rounded-lg px-3 py-2 text-sm hover:bg-ivory-100">Dashboard</Link><Link href="/settings" className="block rounded-lg px-3 py-2 text-sm hover:bg-ivory-100">Account</Link><button type="button" onClick={() => signOut({ callbackUrl: "/" })} className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-ivory-100">Sign out</button></div></details> : <Link href="/login" className="px-3 py-2 text-sm font-semibold hover:text-burgundy-600">Log in</Link>}
      </div>
      {guestPath && <div className="ml-auto flex items-center gap-2 xl:hidden"><button type="button" aria-label="Share wishlist" className="hidden h-9 w-9 items-center justify-center rounded-full border border-gold-300 bg-white min-[400px]:flex" onClick={async () => { try { if (navigator.share) await navigator.share({ url: window.location.href }); else await navigator.clipboard.writeText(window.location.href); } catch {} }}><Share2 size={16}/></button><Link href={`${guestPath}/rsvp`} className="hidden h-9 items-center gap-1 rounded-full bg-burgundy-600 px-3 text-xs font-semibold text-white sm:inline-flex"><CalendarDays size={14}/> Details</Link></div>}
      {session ? <details className="relative ml-auto xl:hidden"><summary aria-label={`${firstName} account menu`} className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-full bg-burgundy-600 text-xs font-bold text-white shadow-soft [&::-webkit-details-marker]:hidden">{initial}</summary><div className="absolute right-0 top-full z-50 mt-2 min-w-40 rounded-xl border border-ivory-300 bg-white p-1.5 shadow-soft"><Link href="/dashboard" className="block rounded-lg px-3 py-2 text-sm hover:bg-ivory-100">Dashboard</Link><Link href="/settings" className="block rounded-lg px-3 py-2 text-sm hover:bg-ivory-100">Account</Link><button type="button" onClick={() => signOut({ callbackUrl: "/" })} className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-ivory-100">Sign out</button></div></details> : <button type="button" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ivory-300 bg-white xl:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={20} /> : <Menu size={20} />}</button>}
    </div>
    {open && !session && <nav className="space-y-1 border-t border-ivory-300 bg-white px-4 py-3 text-sm xl:hidden" aria-label="Mobile navigation">
      {links.map(link => <Link key={link.href} href={link.href} className="block rounded-xl px-3 py-2.5" onClick={() => setOpen(false)}>{link.label}</Link>)}
      <Link href="/login" className="block rounded-xl px-3 py-2.5" onClick={() => setOpen(false)}>Log in</Link>
    </nav>}
  </header>;
}
