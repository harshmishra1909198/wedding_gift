"use client";
import { useEffect, useRef, useState } from "react";
import { ActionForm, Field, api, inputClass } from "@/components/workspace-ui";
import { CreditCard } from "lucide-react";
import { formatINR } from "@/lib/utils";

interface RequestDetails {
  id: string; amount: string; upiId: string; recipient: string; expiresAt: string; url: string; qr: string;
}
export function DirectContribution({ eventId, itemId, remaining, dialogRef }: { dialogRef?: React.RefObject<HTMLDialogElement | null>; eventId: string; itemId?: string; remaining?: number }) {
  const key = `upi-contribution:${eventId}:${itemId ?? "shagun"}`;
  const localDialog = useRef<HTMLDialogElement>(null);
  const dialog = dialogRef ?? localDialog;
  const [payment, setPayment] = useState<RequestDetails | null>(null);
  const [reported, setReported] = useState(false);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(key);
      if (saved) setPayment(JSON.parse(saved));
    } catch {}
  }, [key]);
  useEffect(() => {
    if (!payment) return;
    const delay = Date.parse(payment.expiresAt) - Date.now();
    setExpired(delay <= 0);
    const timer = setTimeout(() => setExpired(true), Math.max(delay, 0));
    return () => clearTimeout(timer);
  }, [payment]);
  const form = <div className="mt-4">{reported ? <p role="status">UTR submitted. The couple will check their bank and confirm receipt.</p> : payment ? <>
      {expired ? <p>This QR has expired. If you already paid, keep your UTR and contact the couple.</p> : <>
        <p>{formatINR(payment.amount)} to <strong>{payment.recipient}</strong> · {payment.upiId}</p>
        <img src={payment.qr} alt={`UPI QR for ${formatINR(payment.amount)}`} className="my-3 w-44"/>
        <a className="action-link mb-3" href={payment.url}>Pay via UPI</a>
        <p className="mb-3 text-xs">Pay and submit your UTR before {new Date(payment.expiresAt).toLocaleTimeString()}.</p>
        <ActionForm label="Submit payment reference" onSubmit={async form => {
          await api("/api/upi-contributions", "POST", { action: "REPORT", eventId, id: payment.id, reference: form.get("reference") });
          setReported(true);
          sessionStorage.removeItem(key);
        }}><Field label="12-digit UTR after payment"><input required name="reference" inputMode="numeric" pattern="[0-9]{12}" className={inputClass}/></Field></ActionForm>
      </>}
      {expired && <button type="button" className="action-link" onClick={() => { sessionStorage.removeItem(key); setPayment(null); setExpired(false); }}>Start a new payment</button>}
    </> : <ActionForm label="Generate payment QR" onSubmit={async form => {
      const details = await api<RequestDetails>("/api/upi-contributions", "POST", { action: "OPEN", eventId, wishlistItemId: itemId, ...Object.fromEntries(form) });
      setPayment(details);
      try { sessionStorage.setItem(key, JSON.stringify(details)); } catch {}
    }}>
      <Field label="Your name"><input className={inputClass} name="guestName" required minLength={2} maxLength={120}/></Field>
      <Field label="Mobile number"><input className={inputClass} name="guestPhone" type="tel" required pattern="[6-9][0-9]{9}"/></Field>
      <Field label="Amount (₹)"><input className={inputClass} name="amount" type="number" min="0.01" step="0.01" max={Math.min(remaining ?? 1000000, 1000000)} required/></Field>
    </ActionForm>}</div>;

  if (itemId) return <>
    <p className="text-sm font-semibold">{reported ? "Step 4 · Awaiting confirmation" : payment ? "Step 3 · Pay and submit UTR" : "Step 2 · Contribution details"}</p>
    {form}
  </>;

  return <>
    <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#0f5c5c] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0a4444]">
      <CreditCard size={17}/> Send a Wedding Gift
    </button>
    <dialog ref={dialog} aria-label="Send a Wedding Gift" className="m-auto max-h-[85dvh] w-[min(92vw,26rem)] overflow-y-auto overscroll-contain rounded-3xl bg-white p-5 shadow-xl backdrop:bg-black/45">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-serif text-xl font-semibold">Send a Wedding Gift</h2>
        <button type="button" className="rounded-full px-3 py-2 text-sm" onClick={() => dialog.current?.close()}>Close</button>
      </div>
      {form}
    </dialog>
  </>;
}
