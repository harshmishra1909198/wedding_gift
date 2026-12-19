"use client";
import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Gift, Menu, X, CalendarDays, Share2 } from "lucide-react";

export function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const onHome = pathname === "/";
  const guestMatch = pathname.match(/^\/(wedding|engagement|birthday|anniversary|baby-shower|housewarming|corporate|custom)\/[^/]+/);
  const guestPath = guestMatch?.[0];
  const role = session?.user?.role;
  const links = onHome ? [
    { href: "#how-it-works", label: "How it Works" },
    { href: "#stories", label: "Stories" },
    { href: "#faq", label: "FAQ" }
  ] : [
    { href: "/", label: "Home" },
    { href: "/wedding/aman-priya", label: "Sample wishlist" },
    { href: "/pricing", label: "Pricing" }
  ];
  return <header className="sticky top-0 z-40 border-b border-ivory-300/80 bg-ivory-100/95 backdrop-blur-xl">
    <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
      <Link href="/" className="flex shrink-0 items-center gap-2.5" onClick={() => setOpen(false)}>
        <span className={guestPath ? "flex h-9 w-9 items-center justify-center text-gold-600" : "flex h-9 w-9 items-center justify-center rounded-full bg-burgundy-600 text-white shadow-soft"}><Gift size={guestPath ? 27 : 18} strokeWidth={1.8} /></span>
        <span className="font-serif text-xl font-semibold tracking-tight text-burgundy-800">BookMy<span className={guestPath ? "text-gold-600" : ""}>Tohfa</span></span>
      </Link>
      <nav className="hidden items-center gap-5 text-sm font-medium text-muted-foreground xl:flex" aria-label="Main navigation">
        {links.map(link => <Link key={link.href} href={link.href} className="hover:text-burgundy-600">{link.label}</Link>)}
        {session && <Link href="/dashboard" className="hover:text-burgundy-600">Dashboard</Link>}
        {session && (role === "PLANNER" || role === "SUPER_ADMIN") && <Link href="/planner" className="hover:text-burgundy-600">Planner</Link>}
        {role === "SUPER_ADMIN" && <Link href="/admin" className="hover:text-burgundy-600">Admin</Link>}
      </nav>
      <div className="hidden items-center gap-2 xl:flex">
        {session ? <><Link href="/settings" className="px-3 py-2 text-sm font-semibold hover:text-burgundy-600">Account</Link><button onClick={() => signOut({ callbackUrl: "/" })} className="px-3 py-2 text-sm font-semibold hover:text-burgundy-600">Sign out</button></> : <Link href="/login" className="px-3 py-2 text-sm font-semibold hover:text-burgundy-600">Log in</Link>}
        <Link href={session ? "/events/new" : "/register"} className="rounded-full bg-burgundy-600 px-5 py-2.5 text-sm font-semibold text-white shadow-soft transition hover:bg-burgundy-700">Create Wishlist</Link>
      </div>
      {guestPath && <div className="ml-auto flex items-center gap-2 xl:hidden"><button type="button" aria-label="Share wishlist" className="hidden h-9 w-9 items-center justify-center rounded-full border border-gold-300 bg-white min-[400px]:flex" onClick={async () => { try { if (navigator.share) await navigator.share({ url: window.location.href }); else await navigator.clipboard.writeText(window.location.href); } catch {} }}><Share2 size={16}/></button><Link href={`${guestPath}/rsvp`} className="hidden h-9 items-center gap-1 rounded-full bg-burgundy-600 px-3 text-xs font-semibold text-white sm:inline-flex"><CalendarDays size={14}/> Details</Link></div>}
      <button type="button" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ivory-300 bg-white xl:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
    </div>
    {open && <nav className="space-y-1 border-t border-ivory-300 bg-white px-4 py-3 text-sm xl:hidden" aria-label="Mobile navigation">
      {links.map(link => <Link key={link.href} href={link.href} className="block rounded-xl px-3 py-2.5" onClick={() => setOpen(false)}>{link.label}</Link>)}
      {session && <Link href="/dashboard" className="block rounded-xl px-3 py-2.5" onClick={() => setOpen(false)}>Dashboard</Link>}
      {role === "SUPER_ADMIN" && <Link href="/admin" className="block rounded-xl px-3 py-2.5" onClick={() => setOpen(false)}>Admin</Link>}
      {session ? <button className="block w-full rounded-xl px-3 py-2.5 text-left" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button> : <Link href="/login" className="block rounded-xl px-3 py-2.5" onClick={() => setOpen(false)}>Log in</Link>}
      <Link href={session ? "/events/new" : "/register"} className="mt-2 block rounded-full bg-burgundy-600 px-5 py-3 text-center font-semibold text-white" onClick={() => setOpen(false)}>Create Wishlist</Link>
    </nav>}
  </header>;
}
