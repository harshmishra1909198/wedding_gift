"use client";
import { DirectContribution } from "@/components/direct-contribution";
import { ReservationPayment } from "@/components/reservation-payment";
import { CashfreeContribution } from "@/components/cashfree-contribution";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Gift, MapPin, LockKeyhole, ArrowUpRight, Share2, CalendarDays, Heart, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionForm, Field, Loading, Notice, Panel, api, inputClass } from "@/components/workspace-ui";
import { formatEventTime, formatINR } from "@/lib/utils";
import type { EventView, GiftItem } from "@/lib/view-types";
interface Reservation { paymentStatus?: string; reservationCode: string; status: string; expiresAt: string; wishlistItemId: string }
const visibleGiftImage = (url?: string | null) => url || "/default-celebration-cover.jpeg";
export function GuestEvent({ eventType, slug, rsvpOnly = false }: { eventType: string; slug: string; rsvpOnly?: boolean }) {
  const [event, setEvent] = useState<EventView | null>(null); const [error, setError] = useState(""); const [lockedId, setLockedId] = useState(""); const [reservation, setReservation] = useState<Reservation | null>(null);
  const [bookingStep, setBookingStep] = useState<"choose" | "reserve" | "contribute" | "receipt">("choose");
  const [contributionGift, setContributionGift] = useState<GiftItem | null>(null);
  const contributionDialog = useRef<HTMLDialogElement>(null);
  const weddingGiftDialog = useRef<HTMLDialogElement>(null);
  const manageDialog = useRef<HTMLDialogElement>(null);
  const [contributorsExpanded, setContributorsExpanded] = useState(false);
  const reload = useCallback(async () => { try { const response = await fetch(`/api/public/${eventType}/${slug}`, { cache: "no-store" }); if (!response.headers.get("content-type")?.includes("application/json")) throw new Error("The celebration is temporarily unavailable. Please try again."); const data = await response.json(); if (!response.ok) { if (data.locked) setLockedId(data.eventId); throw new Error(data.error || "Unable to load this event"); } setEvent(data.event); setLockedId(""); setError(""); } catch (e) { setError((e as Error).message); } }, [eventType, slug]);
  useEffect(() => {
    void reload();
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [reload]);
  if (!event) return <div className="mx-auto max-w-lg px-4 py-16">{lockedId ? <Panel title="A celebration just for you"><LockKeyhole className="mb-4" /><p className="mb-5 text-sm">Enter the invitation code your host shared.</p><ActionForm label="Open invitation" onSubmit={async form => { await api(`/api/events/${lockedId}/access`, "POST", { accessCode: form.get("accessCode") }); await reload(); }}><Field label="Access code"><input className={inputClass} type="password" name="accessCode" required /></Field></ActionForm></Panel> : error ? <Panel title="We couldn’t open this celebration"><Notice error>{error}</Notice><Button onClick={reload}>Try again</Button><Link href="/" className="ml-4 text-sm underline">Back home</Link></Panel> : <Loading />}</div>;
  const items = event.wishlists.flatMap(w => w.items);
  const featuredFund = items.find(item => item.allowGroupGifting && Number(item.collectedAmount) > 0) || items.find(item => item.allowGroupGifting);
  const fundTarget = featuredFund ? Number(featuredFund.targetAmount || featuredFund.estimatedPrice) : 0;
  const fundRaised = featuredFund ? Number(featuredFund.collectedAmount) : 0;
  const fundPercent = fundTarget > 0 ? Math.min(100, Math.round((fundRaised / fundTarget) * 100)) : 0;
  const available = (i: GiftItem) => i.requiredQuantity - i.reservedQuantity - i.purchasedQuantity > 0 && !["PURCHASED", "RECEIVED", "FULLY_FUNDED", "PARTIALLY_FUNDED"].includes(i.status);

  const invite = event.invitation; const publicPath = `/${eventType}/${slug}`;
  const venue = event.location.trim();
  const city = event.city?.trim() || "";
  const displayLocation = venue && city && !venue.toLowerCase().includes(city.toLowerCase()) ? `${venue}, ${city}` : venue || city;
  const firstName = event.brideName?.trim().split(/\s+/)[0];
  const secondName = event.groomName?.trim().split(/\s+/)[0];
  const heroTitle = firstName && secondName ? `${firstName} & ${secondName}` : firstName || event.title;
  const receipt = reservation && <div className="gift-tools mb-4"><Panel title="Your gift reservation"><Notice>Your reservation is {reservation.status.toLowerCase()}. Save this private code to manage it later: {reservation.reservationCode}</Notice><p className="mb-4 text-sm">{reservation.paymentStatus === "PENDING" ? "Your payment report is awaiting host verification. Do not pay or buy this gift again." : reservation.paymentStatus === "CONFIRMED" ? "The host confirmed receipt of your payment. You do not need to buy this gift again." : `Expires: ${new Date(reservation.expiresAt).toLocaleString("en-IN")}. Buying at a store does not automatically update this registry.`}</p>{!["PENDING", "CONFIRMED"].includes(reservation.paymentStatus || "") && items.find(i => i.id === reservation.wishlistItemId)?.productUrl && <a className="action-link mb-4" target="_blank" rel="noopener noreferrer" href={items.find(i => i.id === reservation.wishlistItemId)?.productUrl || ""}>Buy from store ↗</a>}{(event.upiEnabled || ["PENDING", "CONFIRMED"].includes(reservation.paymentStatus || "")) && <ReservationPayment key={reservation.reservationCode} reservationCode={reservation.reservationCode} onStatusChange={paymentStatus => setReservation(current => current ? { ...current, paymentStatus, ...(paymentStatus === "CONFIRMED" ? { status: "PURCHASED" } : {}) } : current)} onChange={reload} />}</Panel></div>;
  function openBooking(item: GiftItem, step: "choose" | "contribute") {
    setContributionGift(item);
    setBookingStep(step);
    contributionDialog.current?.showModal();
  }
  return <div className="bg-ivory-100"><div className="mx-auto max-w-6xl px-0 pt-0 sm:px-6 sm:pt-8">
    <section className="mx-auto max-w-5xl overflow-hidden bg-[#fffaf3] shadow-card sm:rounded-[36px]">
      <div><div className="relative h-[350px] overflow-hidden bg-burgundy-100 sm:h-[430px] lg:h-[510px]">
        <img src={event.coverImage || "/default-celebration-cover.jpeg"} alt={`${event.title} celebration`} className="h-full w-full object-cover object-[center_25%]" />
        <svg className="absolute -bottom-px left-0 h-[120px] w-full sm:h-[130px]" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 82 C180 5 300 18 470 50 C650 91 810 83 1000 18 L1000 100 L0 100 Z" fill="#fffaf3"/><path d="M0 82 C180 5 300 18 470 50 C650 91 810 83 1000 18" fill="none" stroke="#c99745" strokeWidth="3"/></svg>
      </div>
      <div className="relative px-5 pb-5 pt-3 text-center sm:px-10 sm:pb-6">
        <div className="mx-auto mb-3 flex max-w-xl items-center justify-center gap-3 text-[10px] font-bold uppercase tracking-[.22em] text-burgundy-800 sm:mb-4 sm:text-xs sm:tracking-[.3em]"><span className="h-px min-w-5 flex-1 bg-gold-400"/>You&apos;re invited to celebrate<span className="h-px min-w-5 flex-1 bg-gold-400"/></div>
        <h1 className="mx-auto max-w-3xl break-words font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-burgundy-800 sm:text-5xl lg:text-6xl">{heroTitle}</h1>
        <div className="mx-auto mt-3 flex max-w-2xl flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-burgundy-700">
          <span className="inline-flex items-center gap-2"><CalendarDays size={16}/>{new Date(event.eventDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}{event.eventTime && <span>· {formatEventTime(event.eventTime)}</span>}</span>
          {displayLocation && <span className="inline-flex items-center gap-1.5"><MapPin className="shrink-0" size={16}/>{displayLocation}</span>}
        </div>
        <p className="mx-auto mt-3 max-w-xl whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{event.welcomeMessage || "We’re so glad you’re celebrating with us."}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {!rsvpOnly && event.upiEnabled && <Button className="rounded-full" onClick={() => weddingGiftDialog.current?.showModal()}>Send a Wedding Gift</Button>}
          <a className="inline-flex items-center rounded-full border border-gold-300 bg-white px-5 py-2 text-sm font-semibold text-burgundy-700" href={rsvpOnly ? publicPath + "#wishlist" : "#wishlist"}>Book a Gift</a>
        </div>
      </div></div>
      <div className="px-5 pb-5 sm:px-10">
        <div className="mx-auto grid max-w-3xl grid-cols-4 divide-x divide-gold-300/70 rounded-2xl border border-ivory-300 bg-white/70 py-3 shadow-soft sm:py-4">{[
          { icon: Gift, value: items.reduce((sum, item) => sum + item.requiredQuantity, 0), label: "Gifts on Wishlist" },
          { icon: Heart, value: items.reduce((sum, item) => sum + item.reservedQuantity + item.purchasedQuantity, 0), label: "Reserved" },
          { icon: Users, value: event.rsvps.filter(r => r.attendanceStatus === "ATTENDING").reduce((sum, r) => sum + r.guestCount, 0), label: "Loved Ones" },
          { icon: Gift, value: items.reduce((sum, item) => sum + Math.max(0, item.requiredQuantity - item.reservedQuantity - item.purchasedQuantity), 0), label: "Still Available" }
        ].map(stat => <div key={stat.label} className="flex min-w-0 flex-col items-center px-1 text-burgundy-800"><stat.icon size={20} strokeWidth={1.7} className="mb-1 text-burgundy-600 sm:h-6 sm:w-6"/><strong className="text-base leading-none sm:text-xl">{stat.value}</strong><span className="mt-1 text-center text-[9px] leading-tight sm:text-xs">{stat.label}</span></div>)}</div>
        <div className="mt-4 flex justify-center"><button type="button" className="inline-flex items-center gap-1 text-xs font-semibold text-burgundy-600" onClick={async () => { try { if (navigator.share) await navigator.share({ title: event.title, url: window.location.href }); else await navigator.clipboard.writeText(window.location.href); } catch {} }}><Share2 size={14}/> Share this wishlist</button></div>
      </div>
    </section>
    <div className="mt-8 space-y-9 px-4 sm:px-0"><Notice error>{error}</Notice>
  {rsvpOnly ? <div className="mx-auto max-w-3xl"><Panel title={invite?.headline || "You’re warmly invited"}>{invite?.storyText && <p className="mb-6 whitespace-pre-line text-sm leading-7">{invite.storyText}</p>}<p className="font-serif text-xl">{invite?.venueName || event.location}</p><p className="mt-2 text-sm text-muted-foreground">{invite?.venueAddress || event.location}</p>{(invite?.googleMapsUrl || event.googleMapsUrl) && <a className="mt-4 inline-flex gap-2 text-sm underline" href={invite?.googleMapsUrl || event.googleMapsUrl || ""} target="_blank" rel="noopener noreferrer">Open directions <ArrowUpRight size={15} /></a>}{invite?.dressCode && <p className="mt-4 text-sm">Dress code: {invite.dressCode}</p>}<div className="mt-6 space-y-3">{invite?.scheduleJson?.map((s, i) => <div key={i} className="rounded-xl bg-ivory-100 p-4"><b className="text-sm">{s.name}</b><p className="mt-1 text-xs">{s.date} · {s.time} · {s.venue}</p></div>)}</div></Panel></div> : <>
  {(event.upiEnabled || featuredFund) && <div className="mx-auto grid grid-cols-1 w-[calc(100%-0.5rem)] max-w-3xl items-start gap-4 sm:w-[calc(100%-5rem)]">
  {event.upiEnabled && <section aria-label="Wedding Gift" className="min-w-0 rounded-3xl border border-[#eee1c9] bg-white p-5 text-[#1d272b] shadow-soft">
    <div className="flex items-start gap-3"><img src={event.coverImage || "/default-celebration-cover.jpeg"} alt="" className="h-16 w-16 shrink-0 rounded-2xl object-cover"/>
      <div className="min-w-0"><span className="rounded-full bg-[#f6efe2] px-2 py-1 text-[10px] font-semibold uppercase tracking-wide">Wedding Gift Fund</span>
        <h2 className="mt-1 break-words font-serif text-xl font-semibold leading-tight">Wedding Gift for {heroTitle}</h2>
        <p className="mt-1 text-xs text-muted-foreground">Direct to the host’s UPI account</p></div>
    </div>
    {event.shagun?.total != null && <div className="mt-5 border-b border-[#ebdfca] pb-3"><strong className="font-serif text-3xl font-semibold text-[#0f5c5c]">{formatINR(event.shagun.total)}</strong><span className="ml-2 text-xs text-muted-foreground">received in wedding gifts</span></div>}
    <DirectContribution eventId={event.id} dialogRef={weddingGiftDialog}/>
    {event.shagun && event.shagun.count > 0 && <details open className="group mt-4 border-t border-[#eee4d5] pt-3">
      <summary className="flex cursor-pointer list-none justify-between text-xs font-semibold">Recent contributions ({event.shagun.count})<span className="text-[#0f5c5c] group-open:hidden">Show</span><span className="hidden text-[#0f5c5c] group-open:inline">Hide</span></summary>
      <ul className="mt-3 space-y-2">{event.shagun.recent.map((c, i) => <li key={i} className="flex items-center gap-2 rounded-xl bg-[#faf8f4] px-3 py-2 text-sm">
        <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#e6f2f2] text-[10px] font-bold uppercase text-[#0f5c5c]">{c.name.trim().split(/\s+/).slice(0,2).map(n => n[0]).join("")}</span><span className="min-w-0 flex-1 truncate">{c.name}</span>{c.amount != null && <strong className="text-[#0f5c5c]">{formatINR(c.amount)}</strong>}</li>)}</ul>
    </details>}
  </section>}
  {featuredFund && <section id="guest-group-fund" className="min-w-0 scroll-mt-24" aria-label="Group gift fund">

    <div className="rounded-3xl border border-[#eee1c9] bg-white p-5 shadow-soft">
      <div className="flex items-start gap-4 sm:gap-6">{visibleGiftImage(featuredFund.imageUrl) ? <img src={visibleGiftImage(featuredFund.imageUrl)} alt="" className="h-16 w-16 shrink-0 rounded-2xl object-cover"/> : <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-ivory-200 text-burgundy-300 sm:h-28 sm:w-28"><Gift size={32} strokeWidth={1.5}/></span>}<div className="min-w-0"><span className="rounded-full bg-gold-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-burgundy-800">Group gift</span><h3 className="mt-2 font-serif text-xl font-semibold">{featuredFund.name}</h3>{featuredFund.description && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{featuredFund.description}</p>}</div></div>
      <div className="mt-7 flex flex-wrap items-end justify-between gap-2"><p><strong className="font-serif text-3xl font-semibold text-burgundy-600 sm:text-4xl">{formatINR(fundRaised)}</strong><span className="ml-2 text-sm text-muted-foreground">raised of {formatINR(fundTarget)}</span></p><span className="rounded-full bg-burgundy-100 px-3 py-1 text-sm font-bold text-burgundy-600">{fundPercent}%</span></div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-ivory-200"><div className="h-full rounded-full bg-burgundy-600" style={{ width: `${fundPercent}%` }}/></div>
      <a href="#wishlist" className="mt-6 flex min-h-12 items-center justify-center rounded-full bg-burgundy-600 px-5 text-sm font-semibold text-white">Reserve a gift</a>
      {!!featuredFund.contributions?.length && <div className="mt-6 border-t border-ivory-300 pt-5"><div className="flex items-center justify-between gap-3"><h4 className="text-base font-semibold">Recent Contributors ({featuredFund.contributions.length})</h4><button type="button" aria-expanded={contributorsExpanded} aria-controls="recent-contributors" onClick={() => setContributorsExpanded(value => !value)} className="text-sm font-semibold text-burgundy-600">{contributorsExpanded ? "Hide" : "Show"}</button></div><div id="recent-contributors" hidden={!contributorsExpanded} className="mt-4 space-y-2">{featuredFund.contributions.map(contribution => <div key={contribution.id} className="flex items-center justify-between gap-3 rounded-2xl bg-ivory-100 px-4 py-3 text-sm"><span className="truncate">{contribution.contributorName}</span><strong className="shrink-0 text-burgundy-600">{formatINR(contribution.amount)}</strong></div>)}</div></div>}
    </div>
  </section>}
  </div>}
  {event.cashfreeEnabled && <div className="mx-auto w-[calc(100%-0.5rem)] max-w-3xl sm:w-[calc(100%-5rem)]"><CashfreeContribution eventId={event.id} /></div>}

  <section id="wishlist" className="reference-wishlist mx-auto w-[calc(100%-0.5rem)] max-w-3xl scroll-mt-24 sm:w-[calc(100%-5rem)]">
    <div className="mb-3 flex items-center justify-between gap-3"><h2 className="font-serif text-[22px] font-semibold sm:text-2xl">Physical Gifts</h2><span className="text-sm text-[#889499]">{items.length} {items.length === 1 ? "item" : "items"}</span></div>
  {bookingStep !== "receipt" && receipt}
  <div className="reference-cards grid items-start">{items.map(item => {
    const canReserve = available(item);
    const remaining = Math.max(0, Number(item.targetAmount ?? item.estimatedPrice) - Number(item.collectedAmount));
    const canContribute = event.upiEnabled && !item.reservedQuantity && !item.purchasedQuantity && remaining > 0 && (canReserve || item.status === "PARTIALLY_FUNDED");
    const status = item.status === "FULLY_FUNDED" ? "Fully funded" : item.status === "PARTIALLY_FUNDED" ? "Partially funded" : canReserve ? "Available" : item.purchasedQuantity > 0 || ["PURCHASED", "RECEIVED"].includes(item.status) ? "Purchased" : "Reserved";
    return <article key={item.id} className="overflow-hidden rounded-2xl border border-[#c9a96e]/30 bg-white shadow-soft">
      <div className="flex gap-3 p-2.5 sm:gap-4 sm:p-3">
        <img src={visibleGiftImage(item.imageUrl)} alt="" className="h-20 w-20 shrink-0 rounded-xl bg-ivory-100 object-cover sm:h-24 sm:w-24" loading="lazy" />
        <div className="flex min-w-0 flex-1 flex-col py-0.5">
          <div className="flex items-start justify-between gap-2"><h3 className="break-words font-serif text-[15px] font-semibold leading-tight sm:text-lg">{item.name}</h3>
            {item.productUrl && <a href={item.productUrl} target="_blank" rel="noopener noreferrer" aria-label={`View ${item.name} at store`} className="shrink-0 rounded-full p-1 text-muted-foreground hover:bg-ivory-100"><ArrowUpRight size={16}/></a>}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2"><strong className="text-sm tabular-nums">{formatINR(item.estimatedPrice)}</strong>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${canReserve ? "bg-[#e6f2f2] text-[#0f5c5c]" : status === "Reserved" ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"}`}>{status}</span>
          </div>
          <div className="mt-auto flex items-center justify-between gap-2 pt-1.5"><span className="break-words text-xs text-muted-foreground">{item.category.name}</span>
            {canReserve ? <Button size="sm" className="h-8 shrink-0 rounded-full bg-[#0f5c5c] px-4 text-xs text-white" onClick={() => { openBooking(item, "choose"); }}>Book a Gift</Button> : canContribute ? <Button size="sm" onClick={() => { openBooking(item, "contribute"); }}>Contribute</Button> : <span className="text-xs text-[#889499]">{status}</span>}
          </div>
        </div>
      </div>
      {Number(item.collectedAmount) > 0 && <div className="border-t border-ivory-200 px-4 py-3"><progress aria-label="Gift funding progress" className="h-2 w-full accent-[#0f5c5c]" value={Number(item.collectedAmount)} max={Number(item.targetAmount || item.estimatedPrice)}/><p className="mt-1 text-xs text-muted-foreground">{formatINR(item.collectedAmount)} contributed · {formatINR(remaining)} remaining</p></div>}
    </article>;
  })}</div>
  {!items.length && <Panel><p className="py-8 text-center text-sm text-muted-foreground">The hosts are putting their wishlist together. Check back soon.</p></Panel>}
  <nav aria-label="Invitation links" className="my-6 flex justify-center gap-4 text-xs text-muted-foreground">
    <Link href={publicPath + "/rsvp"}>Invitation details</Link>
    <button type="button" onClick={() => manageDialog.current?.showModal()}>Manage reservation</button>
  </nav>
  </section>
  <dialog ref={contributionDialog} aria-label="Book a Gift" onClose={() => setBookingStep("choose")} className="m-auto max-h-[85dvh] w-[min(92vw,28rem)] overflow-auto rounded-3xl bg-white p-5 backdrop:bg-black/40">
    <div className="flex items-center justify-between gap-4">
      <strong className="text-sm text-[#0f5c5c]">Book a Gift</strong>
      <form method="dialog"><button className="rounded-full px-3 py-1 text-sm">Close</button></form>
    </div>
    {contributionGift && <>
      <h2 className="my-3 font-serif text-xl">{contributionGift.name}</h2>
      {bookingStep === "choose" && <div className="grid gap-3">
        <p className="text-sm">Step 1 · How would you like to give?</p>
        <Button onClick={() => setBookingStep("reserve")}>Reserve the whole gift</Button>
        <Button variant="outline" disabled={!event.upiEnabled || !!contributionGift.reservedQuantity || !!contributionGift.purchasedQuantity} onClick={() => setBookingStep("contribute")}>Contribute an amount</Button>
        {(!event.upiEnabled || !!contributionGift.reservedQuantity || !!contributionGift.purchasedQuantity) && <p className="text-xs text-muted-foreground">UPI contributions are unavailable for this gift.</p>}
      </div>}
      {bookingStep === "reserve" && <><p className="mb-3 text-sm font-semibold">Step 2 · Reservation details</p><ActionForm label="Reserve this gift" onSubmit={async form => { const result = await api<{ reservation: Reservation }>("/api/reservations", "POST", { ...Object.fromEntries(form), wishlistItemId: contributionGift.id, isAnonymous: form.get("isAnonymous") === "on", whatsappConsent: false }); setReservation(result.reservation); setBookingStep("receipt"); await reload(); return "Reserved successfully."; }}><div className="grid gap-4 sm:grid-cols-2"><Field label="Your name"><input className={inputClass} name="guestName" required minLength={2} /></Field><Field label="Email (optional)"><input className={inputClass} name="guestEmail" type="email" /></Field><Field label="Quantity"><input className={inputClass} name="quantity" type="number" min="1" max={Math.min(20, contributionGift.requiredQuantity - contributionGift.reservedQuantity - contributionGift.purchasedQuantity)} defaultValue={1} required /></Field><Field label="Personal wish (optional)"><input className={inputClass} name="personalWish" /></Field></div><label className="flex gap-2 text-sm"><input type="checkbox" name="isAnonymous" />Keep my name anonymous</label></ActionForm></>}
      {bookingStep === "contribute" && <DirectContribution key={contributionGift.id} eventId={event.id} itemId={contributionGift.id} remaining={Number(contributionGift.targetAmount ?? contributionGift.estimatedPrice) - Number(contributionGift.collectedAmount)}/>}
      {bookingStep === "receipt" && <><p className="my-3 text-sm font-semibold">Step 3 · Reservation confirmed</p>{receipt}</>}
      {(bookingStep === "reserve" || bookingStep === "contribute") && available(contributionGift) && <button className="mt-4 text-sm underline" onClick={() => setBookingStep("choose")}>Back to options</button>}
    </>}
  </dialog>
  <dialog ref={manageDialog} aria-label="Manage reservation" className="mx-auto my-auto max-h-[85dvh] w-[min(92vw,30rem)] overflow-auto rounded-2xl bg-white p-4 backdrop:bg-black/40">
    <form method="dialog" className="mb-2 text-right"><button className="text-sm underline">Close</button></form>
    <Panel title="Already reserved a gift?"><p className="mb-4 text-sm text-muted-foreground">Use your private reservation code to mark your purchase or release the gift for another guest.</p><ActionForm key={reservation?.reservationCode || "manage"} label="Update reservation" onSubmit={async form => { const result = await api<{ reservation: Reservation }>("/api/reservations", "PATCH", Object.fromEntries(form)); setReservation(result.reservation); await reload(); return `Reservation ${result.reservation.status.toLowerCase()}.`; }}><Field label="Reservation code"><input className={inputClass} name="reservationCode" autoComplete="off" required defaultValue={reservation?.reservationCode || ""} /></Field><Field label="Action"><select className={inputClass} name="action"><option value="MARK_PURCHASED">I have purchased this gift</option><option value="CANCEL">Cancel my reservation</option></select></Field></ActionForm>{event.upiEnabled && <ReservationPayment onChange={reload} />}</Panel>
  </dialog>
  </>}
  </div></div></div>;
}
