"use client";

import { useState } from "react";
import { Search, ArrowUpRight } from "lucide-react";
import { Field, inputClass } from "@/components/workspace-ui";

const stores = {
  google: { name: "Google Shopping", url: "https://www.google.com/search?tbm=shop&q=" },
  amazon: { name: "Amazon India", url: "https://www.amazon.in/s?k=" },
  flipkart: { name: "Flipkart", url: "https://www.flipkart.com/search?q=" }
};

export function ProductSearch({ name, defaultValue = "", label = "Gift name" }: { name: string; defaultValue?: string; label?: string }) {
  const [query, setQuery] = useState(defaultValue);
  const [store, setStore] = useState<keyof typeof stores>("google");
  const searchUrl = `${stores[store].url}${encodeURIComponent(query.trim())}`;
  return <div className="space-y-3">
    <Field label={label}>
      <input className={inputClass} name={name} value={query} onChange={e => setQuery(e.target.value)} required minLength={2} maxLength={200} placeholder="e.g. Philips air fryer, mixer grinder…" />
    </Field>
    <div className="flex flex-wrap items-center gap-2">
      <label className="min-w-0 flex-1"><span className="sr-only">Search store</span><select className={inputClass} value={store} onChange={e => setStore(e.target.value as keyof typeof stores)}>{Object.entries(stores).map(([key, value]) => <option key={key} value={key}>{value.name}</option>)}</select></label>
      {query.trim() ? <a className="action-link whitespace-nowrap" href={searchUrl} target="_blank" rel="noopener noreferrer"><Search size={15} />Search product<ArrowUpRight size={14} /></a> : <button type="button" disabled className="action-link whitespace-nowrap opacity-50"><Search size={15} />Search product</button>}
    </div>
    <p className="text-xs leading-5 text-muted-foreground">Search opens in a new tab. Choose your product, then paste its link and price below to add it to your wishlist.</p>
  </div>;
}
