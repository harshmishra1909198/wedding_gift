import Link from "next/link";
import { Gift, Heart } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-ivory-300/80 bg-ivory-100/90 py-12 text-sm text-burgundy-700">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-burgundy-600 text-gold-400">
              <Gift className="h-4 w-4" />
            </div>
            <span className="font-serif text-lg font-bold text-burgundy-800">GiftSetu AI</span>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Thoughtful, duplicate-free gifting & digital wedding invitations built for modern Indian celebrations.
          </p>
        </div>

        <div>
          <h4 className="mb-3 font-semibold text-burgundy-800">Platform</h4>
          <ul className="space-y-2 text-xs text-muted-foreground">
            <li><Link href="/wedding/aman-priya" className="hover:text-burgundy-700">Live Sample Registry</Link></li>
            <li><Link href="/wedding/aman-priya/rsvp" className="hover:text-burgundy-700">Sample Digital Invitation</Link></li>
            <li><Link href="/pricing" className="hover:text-burgundy-700">Subscription Plans</Link></li>
            <li><Link href="/events/new" className="hover:text-burgundy-700">Create an Event</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 font-semibold text-burgundy-800">Portals</h4>
          <ul className="space-y-2 text-xs text-muted-foreground">
            <li><Link href="/dashboard" className="hover:text-burgundy-700">Couple Dashboard</Link></li>
            <li><Link href="/planner" className="hover:text-burgundy-700">Wedding Planner Hub</Link></li>
            <li><Link href="/admin" className="hover:text-burgundy-700">Super Admin</Link></li>
            <li><Link href="/settings" className="hover:text-burgundy-700">Account Settings</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 font-semibold text-burgundy-800">Trust & Compliance</h4>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Zero duplicate reservations via transactional locking. Online payments and group gifting are coming soon.
          </p>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-7xl flex-col items-center justify-between gap-3 border-t border-ivory-300/60 px-4 pt-6 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
        <p>© {new Date().getFullYear()} GiftSetu AI. All rights reserved.</p>
        <p className="flex items-center gap-1">
          Crafted with <Heart className="h-3.5 w-3.5 fill-burgundy-600 text-burgundy-600" /> for Indian Weddings & Milestones
        </p>
      </div>
    </footer>
  );
}
