"use client";
import { ImageUpload } from "@/components/image-upload";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Notice, inputClass, useResource } from "@/components/workspace-ui";
import type { Category } from "@/lib/view-types";

export function CreationWishlist() {
  const [gifts, setGifts] = useState<string[]>(["first"]);
  const { data, error, reload } = useResource<{ categories: Category[] }>("/api/categories");
  return (
    <section className="space-y-4" aria-label="Wishlist gifts">
      <Notice error>{error}</Notice>
      {error && <Button type="button" variant="outline" onClick={reload}>Retry categories</Button>}
      {data && !data.categories.length && <Notice error>No gift categories are available yet. Ask your administrator to add one, or create your event and add gifts later.</Notice>}
      {gifts.map((id, index) => {
        const name = (field: string) => `gift:${id}:${field}`;
        return (
          <div key={id} className="space-y-3 rounded-2xl border border-ivory-300 bg-ivory-50 p-3 sm:p-4">
            <input type="hidden" name="gift:id" value={id} />
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-serif text-lg">Gift {index + 1}</h3>
              {index > 0 && <Button type="button" variant="ghost" size="sm" aria-label={`Remove gift ${index + 1}`} onClick={() => setGifts(current => current.filter(gift => gift !== id))}><Trash2 size={14} /> Remove</Button>}
            </div>
            <Field label="Gift name"><input className={inputClass} name={name("name")} required minLength={2} maxLength={200} placeholder="e.g. Philips air fryer" /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              
              <Field label="Category"><select className={inputClass} name={name("categoryId")} required defaultValue=""><option value="" disabled>Choose a category</option>{data?.categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></Field>
              <Field label="Estimated price (₹)"><input className={inputClass} name={name("estimatedPrice")} type="number" min={1} max={10000000} step="0.01" required placeholder="2500" /></Field>
              <Field label="Quantity"><input className={inputClass} name={name("requiredQuantity")} type="number" min={1} max={100} defaultValue={1} required /></Field>
              <Field label="Product link (optional)"><input className={inputClass} name={name("productUrl")} type="url" placeholder="https://…" /></Field>
              <Field label="Priority"><select className={inputClass} name={name("priority")} defaultValue="MEDIUM"><option value="HIGH">High — most wanted</option><option value="MEDIUM">Medium</option><option value="LOW">Low — nice to have</option></select></Field>
              <Field label="Description / colour / size (optional)"><textarea className={inputClass} name={name("description")} maxLength={2000} rows={2} /></Field>
            </div>
            <ImageUpload name={name("imageUrl")} label="Gift photo (optional)" searchField={name("name")} />
          </div>
        );
      })}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" disabled={!data?.categories.length || gifts.length >= 500} onClick={() => setGifts(current => [...current, crypto.randomUUID()])}><Plus size={16} />Add another gift</Button>
        <span className="text-xs text-muted-foreground">{gifts.length} gift{gifts.length === 1 ? "" : "s"} · Free plan includes up to 20</span>
      </div>
      {!data && !error && <div role="status" aria-label="Loading gift categories" className="space-y-2 animate-pulse"><span className="sr-only">Loading gift categories…</span><div className="h-3 w-32 rounded-full bg-ivory-300"/><div className="h-11 w-full rounded-xl bg-ivory-200"/></div>}
    </section>
  );
}
