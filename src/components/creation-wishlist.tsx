"use client";
import { ImageUpload } from "@/components/image-upload";

import { useState } from "react";
import { Gift, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Notice, inputClass, useResource } from "@/components/workspace-ui";
import type { Category } from "@/lib/view-types";

export function CreationWishlist() {
  const [gifts, setGifts] = useState<string[]>([]);
  const { data, error, reload } = useResource<{ categories: Category[] }>("/api/categories");
  return (
    <section className="mt-8 space-y-5 border-t border-ivory-300 pt-7" aria-labelledby="creation-wishlist-title">
      <div className="flex items-start gap-3">
        <Gift className="mt-1 shrink-0 text-burgundy-500" size={24} />
        <div>
          <h2 id="creation-wishlist-title" className="font-serif text-2xl">Build your wishlist</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Add gifts now and save them with your event. You can also add or edit gifts later.</p>
        </div>
      </div>
      <Notice error>{error}</Notice>
      {error && <Button type="button" variant="outline" onClick={reload}>Retry categories</Button>}
      {data && !data.categories.length && <Notice error>No gift categories are available yet. Ask your administrator to add one, or create your event and add gifts later.</Notice>}
      {gifts.length === 0 && <div className="rounded-xl border border-dashed border-gold-400 bg-ivory-50 p-5 text-sm text-muted-foreground">What would make your new chapter special? Add your first gift below.</div>}
      {gifts.map((id, index) => {
        const name = (field: string) => `gift:${id}:${field}`;
        return (
          <div key={id} className="space-y-4 rounded-2xl border border-ivory-300 bg-ivory-50 p-4 sm:p-5">
            <input type="hidden" name="gift:id" value={id} />
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-serif text-lg">Gift {index + 1}</h3>
              <Button type="button" variant="ghost" size="sm" aria-label={`Remove gift ${index + 1}`} onClick={() => setGifts(current => current.filter(gift => gift !== id))}><Trash2 size={14} /> Remove</Button>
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
        <Button type="button" variant="outline" disabled={!data?.categories.length || gifts.length >= 500} onClick={() => setGifts(current => [...current, crypto.randomUUID()])}><Plus size={16} />{gifts.length ? "Add another gift" : "Add your first gift"}</Button>
        <span className="text-xs text-muted-foreground">{gifts.length} gift{gifts.length === 1 ? "" : "s"} · Free plan includes up to 20</span>
      </div>
      {!data && !error && <p role="status" className="text-xs text-muted-foreground">Loading gift categories…</p>}
    </section>
  );
}
