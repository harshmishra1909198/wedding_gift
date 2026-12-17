import Link from "next/link";
import {
  Sparkles,
  Gift,
  ShieldCheck,
  QrCode,
  Users,
  HeartHandshake,
  MessageCircle,
  ArrowRight,
  CheckCircle2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function HomePage() {
  return (
    <div className="indian-pattern-bg">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-ivory-300/80 py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="space-y-6">
            <Badge variant="gold" className="px-3 py-1 text-xs">
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              Built for Modern Indian Weddings & Celebrations
            </Badge>
            <h1 className="font-serif text-4xl font-bold tracking-tight text-burgundy-800 sm:text-5xl lg:text-6xl">
              Meaningful Gifts.{" "}
              <span className="text-burgundy-600">Zero Duplicates.</span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Create an elegant wedding or celebration wishlist in minutes. Share via WhatsApp & QR
              code so guests can reserve gifts, shop from Amazon, Flipkart, or IKEA, and choose meaningful home essentials—without awkwardness.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link href="/register">
                <Button size="lg">
                  Create Your Free Wishlist
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/wedding/aman-priya">
                <Button size="lg" variant="outline">
                  Explore Live Demo (Aman & Priya)
                </Button>
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                No guest login required
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Hindi & English AI Assistant
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Digital Invitation + RSVP
              </span>
            </div>
          </div>

          {/* Preview Card */}
          <div className="relative">
            <Card className="overflow-hidden border-gold-400/40 bg-ivory-50 shadow-card">
              <div className="border-b border-ivory-200 bg-gradient-to-br from-burgundy-600 to-burgundy-800 px-6 py-5 text-ivory-50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-gold-200">
                      Sample Registry URL
                    </p>
                    <p className="font-serif text-lg font-semibold">
                      giftsetu.com/wedding/aman-priya
                    </p>
                  </div>
                  <Badge variant="gold">Live Demo</Badge>
                </div>
              </div>
              <CardContent className="space-y-4 p-6">
                <div className="flex items-center justify-between rounded-xl border border-ivory-300 bg-white p-3.5">
                  <div>
                    <p className="text-sm font-semibold text-burgundy-800">
                      Philips Digital Air Fryer (4.1L)
                    </p>
                    <p className="text-xs text-muted-foreground">Amazon India • ₹4,899</p>
                  </div>
                  <Badge variant="success">Available</Badge>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-ivory-300 bg-white p-3.5">
                  <div>
                    <p className="text-sm font-semibold text-burgundy-800">
                      Bosch TrueMixx Mixer Grinder
                    </p>
                    <p className="text-xs text-muted-foreground">Reserved by Rohan Malhotra</p>
                  </div>
                  <Badge variant="warning">Reserved</Badge>
                </div>

                <div className="rounded-xl border border-gold-400/50 bg-gold-100/50 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-burgundy-800">
                      Samsung 324L Refrigerator (Group Gift)
                    </p>
                    <Badge variant="gold">50% Funded</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    ₹15,000 collected of ₹30,000 • 2 contributors
                  </p>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-ivory-300">
                    <div className="h-full w-1/2 rounded-full bg-burgundy-600" />
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <Link href="/wedding/aman-priya" className="flex-1">
                    <Button variant="default" className="w-full">
                      Open Guest Registry
                    </Button>
                  </Link>
                  <Link href="/wedding/aman-priya/rsvp" className="flex-1">
                    <Button variant="outline" className="w-full">
                      View Digital Invite
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-serif text-3xl font-bold text-burgundy-800 sm:text-4xl">
            Thoughtfully Designed for Hosts & Guests
          </h2>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            Everything needed for weddings, engagements, housewarmings, baby showers, and corporate gifting.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: "Atomic Duplicate Prevention",
              desc: "Gift reservations use database transactions and automatic expiry to help prevent duplicate gifts."
            },
            {
              icon: Sparkles,
              title: "AI Wishlist & Bilingual Assistant",
              desc: "AI helps couples curate home essentials without inventing fake prices, and guides guests in Hindi or English within budget."
            },
            {
              icon: Users,
              title: "Group Gifting for Big Items",
              desc: "Coming soon: invite friends and family to contribute toward larger gifts together."
            },
            {
              icon: Gift,
              title: "Any Indian Store Supported",
              desc: "Paste URLs from Amazon.in, Flipkart, IKEA, Myntra, or add local boutique items manually."
            },
            {
              icon: MessageCircle,
              title: "WhatsApp & QR Code Native",
              desc: "Instant high-resolution QR codes for printed wedding cards and 1-tap WhatsApp sharing with families."
            },
            {
              icon: HeartHandshake,
              title: "Tasteful Digital Invitations & RSVP",
              desc: "Share your ceremony schedule, Google Maps venue link, and RSVP tracker—with gifting always kept optional."
            }
          ].map((feat) => (
            <Card key={feat.title} className="transition-shadow hover:shadow-card">
              <CardContent className="space-y-3 p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-100 text-burgundy-600">
                  <feat.icon className="h-5 w-5" />
                </div>
                <h3 className="font-serif text-lg font-semibold text-burgundy-800">{feat.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{feat.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Event Types & CTA */}
      <section className="border-t border-ivory-300/80 bg-ivory-50 py-16">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-serif text-2xl font-bold text-burgundy-800 sm:text-3xl">
            One Platform for Every Milestone
          </h2>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            {[
              "Weddings",
              "Engagements",
              "Housewarmings (Griha Pravesh)",
              "Baby Showers",
              "Anniversaries",
              "Birthdays",
              "Corporate Gifting",
              "Custom Events"
            ].map((label) => (
              <Badge key={label} variant="muted" className="px-3.5 py-1.5 text-xs">
                {label}
              </Badge>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link href="/pricing">
              <Button size="lg" variant="outline">
                Compare Plans (Starts Free)
              </Button>
            </Link>
            <Link href="/events/new">
              <Button size="lg">
                <QrCode className="h-4 w-4" />
                Launch Your Event Page
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
