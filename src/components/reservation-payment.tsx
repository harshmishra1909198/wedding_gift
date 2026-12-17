"use client";
import { useState } from "react";
import { CreditCard, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionForm, Field, Notice, api, inputClass } from "@/components/workspace-ui";
import { formatINR } from "@/lib/utils";
interface PaymentDetails { status: string; amount: number; upiId: string; recipient: string; reference: string | null; upiUrl: string; qr: string; expiresAt: string }
export function ReservationPayment({ reservationCode, onChange, onStatusChange }: { reservationCode?: string; onStatusChange?: (status: string) => void; onChange: () => Promise<void> }) {
  const [code, setCode] = useState(reservationCode || ""); const [payment, setPayment] = useState<PaymentDetails | null>(null); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function load() {
    setBusy(true); setError("");
    try { const result = await api<{ payment: PaymentDetails }>("/api/reservations/payment", "POST", { reservationCode: code.trim(), action: "DETAILS" }); setPayment(result.payment); onStatusChange?.(result.payment.status); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <div className="mt-5 rounded-2xl border border-gold-400/50 bg-ivory-50 p-5">
    <h3 className="flex items-center gap-2 font-serif text-xl"><CreditCard size={20} />Pay the host for this gift</h3>
    <p className="my-3 text-sm leading-6 text-muted-foreground">Send the gift amount directly to the host via UPI instead of buying it from a store. This does not place a product order.</p>
    {!reservationCode && <Field label="Private reservation code"><input className={inputClass} value={code} onChange={e => { setCode(e.target.value); setPayment(null); }} autoComplete="off" /></Field>}
    <Button type="button" className="mt-3" variant="outline" disabled={busy || !code.trim()} onClick={load}><QrCode size={16} />{busy ? "Loading…" : payment ? "Refresh payment status" : "Pay with UPI"}</Button>
    <Notice error>{error}</Notice>
    {payment?.status === "CONFIRMED" && <Notice>The host has confirmed receipt of {formatINR(payment.amount)}. Your gift is fulfilled; you do not need to buy it again.</Notice>}
    {payment?.status === "PENDING" && <Notice>Payment reported · awaiting host verification. Reference: {payment.reference}. Do not pay again. This gift stays reserved while the host checks their bank account.</Notice>}
    {payment && ["NONE", "REJECTED"].includes(payment.status) && <div className="mt-5 space-y-4">
      {payment.status === "REJECTED" && <Notice error>The host could not verify your payment. Check the reference with them before sending any more money.</Notice>}
      <div className="grid gap-4 sm:grid-cols-[180px_1fr]"><img src={payment.qr} alt={`UPI QR for ${payment.recipient}`} className="w-44 rounded-xl border border-ivory-300" /><div className="space-y-2 text-sm"><p className="font-serif text-3xl">{formatINR(payment.amount)}</p><p>Recipient: <b>{payment.recipient}</b></p><p className="break-all">UPI ID: <b>{payment.upiId}</b></p><p className="text-xs text-muted-foreground">Verify the recipient shown by your UPI app before paying. You can also enter this UPI ID manually.</p><a href={payment.upiUrl} className="action-link">Pay by any UPI app</a><p className="text-xs text-muted-foreground">On desktop, scan the QR with your phone. Payment support depends on your UPI app and bank.</p></div></div>
      <p className="text-xs text-muted-foreground">Reservation expires {new Date(payment.expiresAt).toLocaleString("en-IN")}. After paying, submit the reference below before it expires.</p>
      <ActionForm label="Submit payment for host verification" onSubmit={async form => { const result = await api<{ payment: PaymentDetails }>("/api/reservations/payment", "POST", { reservationCode: code.trim(), action: "REPORT", reference: form.get("reference") }); setPayment(result.payment); onStatusChange?.(result.payment.status); await onChange(); return "Reference submitted. The host will verify receipt."; }}><Field label="12-digit UPI transaction reference (UTR)"><input className={inputClass} name="reference" inputMode="numeric" pattern="[0-9]{12}" minLength={12} maxLength={12} required placeholder="From your UPI payment receipt" /></Field><label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" required />I have sent the amount above to the displayed UPI ID.</label></ActionForm>
    </div>}
  </div>;
}
