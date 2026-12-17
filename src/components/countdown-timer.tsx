"use client";

import { useEffect, useState } from "react";
import { getCountdownParts } from "@/lib/utils";

export function CountdownTimer({ targetDate }: { targetDate: string }) {
  const [parts, setParts] = useState(() => getCountdownParts(targetDate));

  useEffect(() => {
    const timer = setInterval(() => {
      setParts(getCountdownParts(targetDate));
    }, 60_000);
    return () => clearInterval(timer);
  }, [targetDate]);

  if (parts.isPast) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/50 bg-gold-100/80 px-4 py-1.5 text-xs font-semibold text-burgundy-800">
        Celebration Day Has Arrived
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-3 rounded-2xl border border-gold-400/40 bg-ivory-50/90 px-4 py-2.5 shadow-soft backdrop-blur">
      <div className="text-center">
        <div className="font-serif text-xl font-bold text-burgundy-700">{parts.days}</div>
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Days</div>
      </div>
      <span className="text-gold-500">•</span>
      <div className="text-center">
        <div className="font-serif text-xl font-bold text-burgundy-700">{parts.hours}</div>
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Hours</div>
      </div>
      <span className="text-gold-500">•</span>
      <div className="text-center">
        <div className="font-serif text-xl font-bold text-burgundy-700">{parts.minutes}</div>
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Mins</div>
      </div>
    </div>
  );
}
