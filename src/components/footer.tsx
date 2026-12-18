import Link from "next/link";
import { Gift, Heart } from "lucide-react";

export function Footer() {
  return <footer className="border-t border-ivory-300 bg-white py-10 text-sm text-muted-foreground">
    <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-[1fr_auto] sm:px-6">
      <div><Link href="/" className="flex items-center gap-2 text-burgundy-800"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-burgundy-600 text-white"><Gift size={15}/></span><span className="font-serif text-lg font-semibold">BookMyTohfa</span></Link><p className="mt-3 max-w-sm text-xs leading-6">Thoughtful wishlists for every celebration. Make sharing and giving feel personal.</p></div>
      <div className="flex flex-wrap content-start gap-x-6 gap-y-3 text-xs font-medium"><Link href="/wedding/aman-priya">Sample wishlist</Link><Link href="/events/new">Create event</Link><Link href="/pricing">Pricing</Link><Link href="/dashboard">Dashboard</Link></div>
    </div>
    <div className="mx-auto mt-8 flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-ivory-300 px-4 pt-5 text-xs sm:px-6"><span>© {new Date().getFullYear()} BookMyTohfa</span><span className="flex items-center gap-1">Made with <Heart size={13} className="text-burgundy-600"/> for meaningful moments</span></div>
  </footer>;
}
