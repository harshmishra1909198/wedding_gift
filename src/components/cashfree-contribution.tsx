"use client";
import { ActionForm, Field, api, inputClass } from "@/components/workspace-ui";

declare global { interface Window { Cashfree?: (options: { mode: "sandbox" | "production" }) => { checkout: (options: { paymentSessionId: string; redirectTarget: string }) => Promise<unknown> } } }

function loadCashfree() {
  if (window.Cashfree) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Cashfree checkout."));
    document.head.appendChild(script);
  });
}

export function CashfreeContribution({ eventId }: { eventId: string }) {
  return <div className="rounded-2xl border border-gold-400/50 bg-white p-5">
    <h2 className="font-serif text-2xl">Contribute any amount</h2>
    <p className="my-3 text-sm text-muted-foreground">Enter an amount and pay through Cashfree. UPI QR is available in checkout where supported. Payment goes to the platform merchant account.</p>
    <ActionForm label="Continue to payment" onSubmit={async form => {
      const result = await api<{ paymentSessionId: string; mode: "sandbox" | "production" }>("/api/cashfree/contributions", "POST", { eventId, guestName: form.get("guestName"), guestPhone: form.get("guestPhone"), amount: Number(form.get("amount")) });
      await loadCashfree();
      if (!window.Cashfree) throw new Error("Cashfree checkout is unavailable.");
      await window.Cashfree({ mode: result.mode }).checkout({ paymentSessionId: result.paymentSessionId, redirectTarget: "_self" });
    }}>
      <div className="grid gap-3 sm:grid-cols-2"><Field label="Your name"><input className={inputClass} name="guestName" minLength={2} maxLength={120} required /></Field><Field label="Mobile number"><input className={inputClass} name="guestPhone" inputMode="numeric" pattern="[6-9][0-9]{9}" required /></Field></div>
      <Field label="Amount (₹)"><input className={inputClass} name="amount" type="number" min="1" max="100000" step="0.01" required /></Field>
    </ActionForm>
  </div>;
}
