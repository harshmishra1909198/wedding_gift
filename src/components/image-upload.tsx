"use client";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ImagePlus, Loader2, Search, Trash2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice, inputClass } from "@/components/workspace-ui";
import type { PickerImage } from "@/lib/product-images";

export function ImageUpload({ name, label = "Photo", defaultValue = "", searchField, onChange }: { name: string; label?: string; defaultValue?: string; searchField?: string; onChange?: (url: string) => void }) {
  const [url, setUrl] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<PickerImage | null>(null);
  const [uploading, setUploading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"upload" | "google">("upload");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PickerImage[]>([]);
  const [searched, setSearched] = useState(false);
  const [broken, setBroken] = useState<string[]>([]);
  const container = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const searchAbort = useRef<AbortController | null>(null);
  const searchRun = useRef(0);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; searchAbort.current?.abort(); searchRun.current++; trigger.current?.focus(); };
  }, [open]);
  function showPicker() {
    const field = container.current?.closest("form")?.elements.namedItem(searchField || "");
    setQuery(field instanceof HTMLInputElement ? field.value.trim() : "");
    setSelected(url ? { id: "current", title: "Current photo", url, thumbnail: url } : null);
    setError(""); setTab("upload"); setResults([]); setSearched(false); setSearching(false); setBroken([]); setOpen(true);
  }
  function close() { if (!uploading) setOpen(false); }
  async function upload(file?: File) {
    if (!file) return;
    setError("");
    if (file.size > 5 * 1024 * 1024) { setError("Choose an image smaller than 5 MB."); return; }
    setUploading(true);
    try {
      const body = new FormData(); body.append("file", file);
      const response = await fetch("/api/images/upload", { method: "POST", body });
      if (!response.headers.get("content-type")?.includes("application/json")) throw new Error("Photo upload is temporarily unavailable. Please try again.");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Upload failed.");
      setSelected({ id: "upload", title: file.name, url: data.url, thumbnail: data.url });
    } catch (e) { setError((e as Error).message); } finally { setUploading(false); if (fileInput.current) fileInput.current.value = ""; }
  }
  async function search() {
    if (query.trim().length < 2) { setError("Type a product name to search."); return; }
    searchAbort.current?.abort(); const controller = new AbortController(); searchAbort.current = controller;
    const run = ++searchRun.current;
    setSearching(true); setError(""); setResults([]); setSearched(false);
    try {
      const response = await fetch(`/api/images/search?q=${encodeURIComponent(query.trim())}`, { signal: controller.signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Search failed.");
      if (searchRun.current === run) { setResults(data.images); setSearched(true); }
    } catch (e) { if (!controller.signal.aborted && searchRun.current === run) setError((e as Error).message); }
    finally { if (searchRun.current === run) setSearching(false); }
  }
  const visibleImages = results.filter(image => !broken.includes(image.id));
  return <div ref={container} className="space-y-3" data-uploading={uploading ? "true" : undefined}>
    <input type="hidden" name={name} value={url} />
    <span className="block text-sm font-medium">{label}</span>
    <button ref={trigger} type="button" onClick={showPicker} className="flex w-full items-center gap-4 rounded-2xl border border-dashed border-gold-400 bg-white p-4 text-left transition hover:border-burgundy-500 hover:bg-ivory-50" aria-haspopup="dialog">
      {url ? <img src={url} alt="Selected photo" className="h-20 w-24 rounded-xl object-contain" /> : <span className="rounded-xl bg-ivory-100 p-4 text-burgundy-500"><ImagePlus size={28} /></span>}
      <span><span className="block text-sm font-semibold">{url ? "Change image" : "Upload photo"}</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">Upload from your device or search Google Images</span></span>
    </button>
    {url && <Button type="button" variant="ghost" size="sm" onClick={() => { setUrl(""); onChange?.(""); }}><Trash2 size={14} />Remove image</Button>}
    {open && createPortal(
      <dialog ref={dialog} aria-labelledby={titleId} onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === e.currentTarget) close(); }} className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-5xl max-h-[90dvh] overflow-hidden rounded-3xl border border-ivory-300 bg-white p-0 text-burgundy-800 shadow-2xl backdrop:bg-black/45 backdrop:backdrop-blur-sm">
        <div className="flex max-h-[90dvh] flex-col">
          <header className="flex shrink-0 items-start justify-between gap-4 border-b border-ivory-200 px-5 py-5 sm:px-7">
            <div><p className="mb-1 text-[10px] font-semibold uppercase tracking-[.2em] text-burgundy-500">Make your wishlist yours</p><h2 id={titleId} className="font-serif text-2xl">Choose a photo</h2><p className="mt-1 text-xs text-muted-foreground">Pick one photo, then select “Use this image”.</p></div>
            <Button type="button" variant="ghost" size="icon" aria-label="Close image picker" disabled={uploading} onClick={close}><X size={20} /></Button>
          </header>
          <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[1fr_280px]">
            <section className="min-w-0 p-5 sm:p-7">
              <div className="mb-5 flex gap-2" aria-label="Image sources">
                <Button type="button" variant={tab === "upload" ? "default" : "outline"} onClick={() => { setTab("upload"); setError(""); }} aria-pressed={tab === "upload"}><Upload size={16} />Upload photo</Button>
                <Button type="button" variant={tab === "google" ? "default" : "outline"} onClick={() => { setTab("google"); setError(""); }} aria-pressed={tab === "google"}><Search size={16} />Google Images</Button>
              </div>
              {tab === "upload" ? <div><p className="mb-4 text-sm text-muted-foreground">Choose a photo from your device.</p><label className={`flex cursor-pointer flex-col items-center gap-3 rounded-2xl border border-dashed border-gold-400 bg-ivory-50 px-4 py-10 text-center ${uploading ? "opacity-60" : "hover:border-burgundy-500"}`}><Upload className="text-burgundy-500" size={32} /><span className="text-sm font-semibold">{uploading ? "Uploading…" : "Choose a file"}</span><span className="text-xs text-muted-foreground">JPG, PNG, WebP · max 5 MB</span><input ref={fileInput} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={e => void upload(e.target.files?.[0])} /></label>{uploading && <p role="status" className="mt-3 text-sm">Uploading your photo…</p>}</div> : <div className="mb-5"><form onSubmit={e => { e.preventDefault(); e.stopPropagation(); void search(); }} className="flex gap-2"><label className="min-w-0 flex-1"><span className="sr-only">Search product images</span><input className={inputClass} value={query} onChange={e => setQuery(e.target.value)} maxLength={160} placeholder="e.g. Philips air fryer" /></label><Button type="submit" disabled={searching || query.trim().length < 2}>{searching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}Search</Button></form><p className="mt-2 text-xs text-muted-foreground">Choose images you have permission to use.</p></div>}
              <Notice error>{error}</Notice>
              {searching && tab === "google" && <div role="status" aria-label="Finding product images" className="grid animate-pulse gap-3 min-[400px]:grid-cols-2 sm:grid-cols-3"><span className="sr-only">Finding product images…</span>{[0, 1, 2, 3, 4, 5].map(index => <div key={index} className="space-y-2 rounded-xl border border-ivory-300 bg-white p-2"><div className="aspect-[4/3] rounded-lg bg-ivory-200"/><div className="h-3 w-3/4 rounded-full bg-ivory-300"/></div>)}</div>}
              {!searching && tab === "google" && !error && !visibleImages.length && <div className="rounded-2xl border border-dashed border-ivory-300 px-5 py-14 text-center"><Search className="mx-auto mb-3 text-burgundy-300" size={32} /><p className="text-sm">{searched ? "No images found. Try another product name." : "Which product are you looking for?"}</p><p className="mt-2 text-xs text-muted-foreground">Search results appear right here.</p></div>}
              {tab === "google" && <div className="grid gap-3 min-[400px]:grid-cols-2 sm:grid-cols-3">{visibleImages.map(image => <div key={image.id} className={`overflow-hidden rounded-xl border ${selected?.url === image.url ? "border-burgundy-600 ring-2 ring-burgundy-200" : "border-ivory-300"}`}><button type="button" className="relative block w-full text-left" onClick={() => setSelected(image)} aria-pressed={selected?.url === image.url} aria-label={`Select ${image.title}`}><img src={image.thumbnail} alt={image.title} referrerPolicy="no-referrer" loading="lazy" onError={() => setBroken(current => [...current, image.id])} className="aspect-[4/3] w-full bg-ivory-50 object-contain" />{selected?.url === image.url && <span className="absolute right-2 top-2 rounded-full bg-burgundy-600 p-1 text-white"><Check size={14} /></span>}<span className="block truncate px-3 py-2 text-xs font-medium">{image.title}</span></button>{image.sourceUrl && <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer" className="block truncate px-3 pb-2 text-[10px] text-muted-foreground underline">{image.source || "View source"} ↗</a>}</div>)}</div>}
            </section>
            <aside className="space-y-5 border-t border-ivory-200 bg-ivory-50 p-5 lg:border-l lg:border-t-0">
              <div className="border-t border-ivory-300 pt-4"><h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Selected image</h3>{selected ? <><img key={selected.url} src={selected.url} alt={selected.title} referrerPolicy="no-referrer" className="aspect-square w-full rounded-xl border border-ivory-300 bg-white object-contain" onError={() => { setSelected(null); setError("This image could not be loaded. Choose another image or upload a file."); }} /><p className="mt-2 break-words text-xs">{selected.title}</p></> : <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-dashed border-ivory-300 text-xs text-muted-foreground">No image selected</div>}</div>
            </aside>
          </div>
          <footer className="flex shrink-0 items-center justify-end gap-3 border-t border-ivory-200 bg-white px-5 py-4"><Button type="button" variant="outline" disabled={uploading} onClick={close}>Cancel</Button><Button type="button" disabled={!selected || uploading} onClick={() => { if (selected) { setUrl(selected.url); onChange?.(selected.url); setOpen(false); } }}><Check size={16} />Use this image</Button></footer>
        </div>
      </dialog>, document.body
    )}
  </div>;
}
