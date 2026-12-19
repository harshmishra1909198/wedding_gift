"use client";
import { useCallback, useEffect, useState, type ReactNode, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
export const inputClass = "min-w-0 w-full rounded-xl border border-ivory-300 bg-white px-4 py-3 text-base outline-none focus:ring-2 focus:ring-burgundy-200 sm:text-sm";
export async function api<T = Record<string, unknown>>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const result = await response.json().catch(() => ({ error: "The service is unavailable. Please try again." }));
  if (!response.ok) throw new Error(result.error || "Request failed");
  return result as T;
}
export function useResource<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const reload = useCallback(async () => { try { setData(await api<T>(url)); setError(""); } catch (e) { setError((e as Error).message); } }, [url]);
  useEffect(() => { void reload(); }, [reload]);
  return { data, error, reload };
}
export function PageHeading({ eyebrow = "YOUR CELEBRATIONS", title, description, children }: { eyebrow?: string; title: string; description?: string; children?: ReactNode }) {
  return <header className="mb-8 flex flex-wrap items-end justify-between gap-5"><div className="min-w-0"><p className="mb-3 text-xs font-semibold uppercase tracking-[.22em] text-burgundy-500">{eyebrow}</p><h1 className="break-words font-serif text-3xl sm:text-4xl">{title}</h1>{description && <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>}</div>{children}</header>;
}
export function Panel({ title, children }: { title?: string; children: ReactNode }) { return <section className="min-w-0 rounded-2xl border border-ivory-300 bg-white p-4 shadow-soft sm:p-7">{title && <h2 className="mb-5 break-words font-serif text-xl">{title}</h2>}{children}</section>; }
export function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="block space-y-2 text-sm font-medium"><span>{label}</span>{children}</label>; }
export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) { return children ? <p role={error ? "alert" : "status"} className={`my-4 rounded-xl border px-4 py-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`}>{children}</p> : null; }
export function Loading() { return <p role="status" className="py-12 text-center text-sm text-muted-foreground">Loading your celebration…</p>; }
export function ActionForm({ onSubmit, children, label = "Save changes" }: { onSubmit: (data: FormData) => Promise<string | void>; children: ReactNode; label?: string }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [message, setMessage] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) { e.preventDefault(); const form = e.currentTarget; if (form.querySelector('[data-uploading="true"]')) { setError("Please wait for your photo upload to finish."); return; } setBusy(true); setError(""); setMessage(""); try { const result = await onSubmit(new FormData(form)); setMessage(result || "Saved successfully."); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } }
  return <form onSubmit={submit} className="space-y-4"><fieldset disabled={busy} className="space-y-4">{children}</fieldset><Notice error>{error}</Notice><Notice>{message}</Notice><Button type="submit" disabled={busy}>{busy ? "Please wait…" : label}</Button></form>;
}
