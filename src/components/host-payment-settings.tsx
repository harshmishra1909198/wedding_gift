"use client";
import { useState } from "react";
import { ActionForm, Field, Notice, api, inputClass } from "@/components/workspace-ui";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";
import type { EventView } from "@/lib/view-types";
export function HostPaymentSettings({ event, reload }: { event: EventView; reload: () => Promise<void> }) {
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState<{ proofId: string; upiId: string; upiName: string; environment: string } | null>(null);
  const settingsUrl = `/api/events/${event.id}/payment-settings`;
  const reports = event.reservations.filter(r => r.paymentStatus === "PENDING" || r.paymentStatus === "CONFIRMED" || r.paymentStatus === "REJECTED");
  const direct = event.directContributions ?? [];
  const pendingCount = reports.filter(r => r.paymentStatus === "PENDING").length + direct.filter(c => c.status === "PENDING").length;
  async function review(id: string, action: "CONFIRM" | "REJECT", contribution = false) {
    if (!window.confirm(action === "CONFIRM" ? "Have you checked your bank/UPI app and received this exact amount and transaction reference? Confirm only after checking." : "Mark this payment as not verified? No refund or money transfer will be performed.")) return;
    setBusy(true); setError("");
    try { await api(`/api/events/${event.id}/payment-review`, "PATCH", { [contribution ? "contributionId" : "reservationId"]: id, action }); await reload(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <><details className="mb-6 rounded-2xl border border-ivory-300 bg-white p-5">
    <summary className="cursor-pointer font-serif text-xl">Guest payments · {event.upiId ? "UPI enabled" : "Set up your UPI"}{pendingCount > 0 && <span className="ml-3 text-sm text-burgundy-500">{pendingCount} awaiting review</span>}</summary>
    <div className="mt-5 grid items-start gap-6 lg:grid-cols-2"><div><p className="mb-4 text-sm leading-6 text-muted-foreground">Guests can send a wedding gift or contribute towards a gift directly to your UPI account. Only the event owner can change the recipient or confirm receipt. QR codes do not automatically verify payments.</p>{event.upiId && <p className="mb-3 text-sm">Current recipient: {event.upiName} · {event.upiId}</p>}
    <ActionForm label="Verify UPI ID" onSubmit={async form => {
      setChecked(null);
      const result = await api<NonNullable<typeof checked>>(settingsUrl, "POST", { upiId: form.get("upiId"), consent: form.get("consent") === "on" });
      setChecked(result);
      return result.environment === "sandbox" ? "Sandbox test result. Live payments require production verification." : "Check the bank-registered name below.";
    }}>
      <Field label="Your UPI ID"><input className={inputClass} name="upiId" required defaultValue={event.upiId || ""} onChange={() => setChecked(null)} maxLength={120} placeholder="yourname@bank"/></Field>
      <label className="flex items-start gap-2 text-sm"><input name="consent" type="checkbox" required onChange={() => setChecked(null)}/>I agree to share this UPI ID with Cashfree to verify the recipient by penny drop.</label>
    </ActionForm>
    {checked && <div className="mt-4 rounded-xl border p-4"><p>Bank-registered recipient: <strong>{checked.upiName}</strong></p><p>{checked.upiId}</p>
      {checked.environment === "production" && <ActionForm label="Confirm recipient and enable UPI" onSubmit={async () => { await api(settingsUrl, "PATCH", { enabled: true, proofId: checked.proofId }); setChecked(null); await reload(); return "Recipient saved."; }}>{null}</ActionForm>}</div>}
    {event.upiId && <div className="mt-4"><ActionForm label="Disable guest UPI payments" onSubmit={async () => { await api(settingsUrl, "PATCH", { enabled: false }); setChecked(null); await reload(); return "UPI disabled."; }}>{null}</ActionForm></div>}</div>
    <div><h3 className="mb-3 font-serif text-lg">Payment reports</h3><Notice error>{error}</Notice>{direct.map(c => <div key={c.id} className="mb-3 rounded-xl border p-4 text-sm">
      <strong>{c.item?.name ?? "Wedding Gift"} · {c.amount == null ? "Amount hidden" : formatINR(c.amount)}</strong>
      <p>{c.guestName} · UTR {c.reference}</p><p>Recipient: {c.upiId} · {c.status}</p>
      {c.status === "PENDING" && <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" disabled={busy} onClick={() => review(c.id, "CONFIRM", true)}>Confirm received</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => review(c.id, "REJECT", true)}>Not received</Button></div>}
    </div>)}{!reports.length && !direct.length && <p className="text-sm text-muted-foreground">Guest payment reports will appear here.</p>}{reports.map(r => <div key={r.id} className="mb-3 rounded-xl border border-ivory-200 p-4 text-sm"><p className="font-semibold">{r.isAnonymous ? "Anonymous guest" : r.guestName} · {formatINR(r.paymentAmount)}</p><p className="mt-2">{event.wishlists.flatMap(w => w.items).find(i => i.id === r.wishlistItemId)?.name} × {r.quantity}</p><p className="mt-1">UTR: {r.paymentReference}</p><p className="mt-1 break-all text-xs text-muted-foreground">Recipient: {r.paymentUpiId} · {r.paymentStatus === "CONFIRMED" ? "Host confirmed receipt" : r.paymentStatus === "REJECTED" ? "Not verified" : "Awaiting your bank verification"}</p>{r.paymentStatus === "PENDING" && <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" disabled={busy} onClick={() => review(r.id, "CONFIRM")}>Confirm received</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => review(r.id, "REJECT")}>Not received</Button></div>}</div>)}</div></div>
  </details>{event.cashfreeContributions?.length ? <div className="mb-6 rounded-2xl border border-ivory-300 bg-white p-5"><h3 className="font-serif text-xl">Cashfree contributions</h3><p className="my-2 text-xs text-muted-foreground">These payments settle to the platform merchant account.</p>{event.cashfreeContributions.map(c => <p key={c.id} className="border-t py-2 text-sm">{c.guestName} · {formatINR(c.amount)} · {c.status}</p>)}</div> : null}</>;
}
