"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function PaymentResultPage() {
  const [status, setStatus] = useState("Checking payment…");
  useEffect(() => {
    const orderId = new URLSearchParams(window.location.search).get("order_id");
    if (!orderId) { setStatus("Payment order missing."); return; }
    let attempts = 0;
    const check = async () => {
      try {
        const response = await fetch(`/api/cashfree/contributions/${encodeURIComponent(orderId)}`, { cache: "no-store" });
        const result = await response.json();
        if (result.status === "PAID") { setStatus("Payment confirmed. Thank you for your contribution!"); return; }
        if (result.status === "EXPIRED") { setStatus("This payment order expired."); return; }
      } catch { /* retry shortly */ }
      if (++attempts < 12) setTimeout(check, 2500);
      else setStatus("Payment is still pending. Please check again later before paying again.");
    };
    void check();
  }, []);
  return <main className="mx-auto max-w-xl px-5 py-24 text-center"><h1 className="font-serif text-3xl">Contribution status</h1><p className="my-6">{status}</p><Link href="/" className="action-link">Back to BookMyTohfa</Link></main>;
}
