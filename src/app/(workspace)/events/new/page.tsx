"use client";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CircleHelp, Gift, RotateCcw } from "lucide-react";
import { ImageUpload } from "@/components/image-upload";
import { CreationWishlist } from "@/components/creation-wishlist";
import { Field, Notice, api, inputClass } from "@/components/workspace-ui";

const defaultCover = "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=85";
const occasions = [
  ["WEDDING", "Wedding"], ["ENGAGEMENT", "Engagement"], ["BIRTHDAY", "Birthday"], ["ANNIVERSARY", "Anniversary"],
  ["BABY_SHOWER", "Baby shower"], ["HOUSEWARMING", "Housewarming"], ["CORPORATE", "Corporate"], ["CUSTOM", "Other"]
];
export default function CreateEvent() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(1);
  const [occasion, setOccasion] = useState("WEDDING");
  const [uploadedCover, setUploadedCover] = useState("");
  const [formKey, setFormKey] = useState(0);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [city, setCity] = useState("");
  const [note, setNote] = useState("");
  const [visibility, setVisibility] = useState("PUBLIC");
  const [showVisibilityNote, setShowVisibilityNote] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function advance() {
    const form = formRef.current;
    if (!form) return;
    const section = form.querySelector<HTMLElement>(`[data-step="${step}"]`);
    const invalid = [...(section?.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea") || [])].find(el => !el.checkValidity());
    if (invalid) { invalid.reportValidity(); return; }
    setStep(Math.min(3, step + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true); setError("");
    try {
      const data = new FormData(form);
      const values = Object.fromEntries(Array.from(data.entries()).filter(([key]) => !key.startsWith("gift:") && key !== "uploadedCover"));
      const wishlistItems = data.getAll("gift:id").map(id => Object.fromEntries(["name", "categoryId", "estimatedPrice", "requiredQuantity", "productUrl", "imageUrl", "description", "priority"].map(key => [key, data.get(`gift:${id}:${key}`)])));
      if (!values.accessCode) delete values.accessCode;
      values.coverImage = uploadedCover || defaultCover;
      const { event } = await api<{ event: { id: string } }>("/api/events", "POST", { ...values, wishlistItems });
      router.push(`/events/${event.id}`);
    } catch (cause) { setError((cause as Error).message); } finally { setBusy(false); }
  }
  return <div className="mx-auto w-full max-w-5xl pb-10 sm:rounded-[36px] sm:border sm:border-ivory-300 sm:bg-ivory-100 sm:p-6 sm:shadow-card lg:p-8">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-4"><div className="flex items-start gap-3 text-burgundy-800"><span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-burgundy-600 text-white"><Gift size={16}/></span><div><h1 className="font-serif text-2xl font-semibold sm:text-3xl">Create your wishlist</h1><p className="mt-1 text-xs text-muted-foreground">Start with the details. You can edit them later.</p></div></div><button type="button" className="flex shrink-0 items-center gap-1 rounded-full border border-ivory-300 bg-white px-3 py-1.5 text-xs font-semibold" onClick={() => { formRef.current?.reset(); setStep(1); setTitle(""); setCity(""); setDate(""); setNote(""); setUploadedCover(""); setOccasion("WEDDING"); setVisibility("PUBLIC"); setError(""); setFormKey(k => k + 1); }}><RotateCcw size={12}/> Reset</button></div>
    <div className="mb-6 grid grid-cols-3 gap-2">{["Details", "Gifts", "Preview"].map((label,index)=><button type="button" key={label} onClick={() => index + 1 < step && setStep(index + 1)} className="text-left"><span className={`mb-1 block h-1 rounded-full ${index + 1 <= step ? "bg-burgundy-600" : "bg-ivory-300"}`}/><span className={`text-[11px] font-semibold ${index + 1 <= step ? "text-burgundy-600" : "text-muted-foreground"}`}>{index + 1}. {label}</span></button>)}</div>
    <form key={formKey} ref={formRef} onSubmit={submit} className="space-y-5">
      <section data-step="1" className={step === 1 ? "mx-auto max-w-2xl" : "hidden"}>
        <div className="min-w-0 space-y-4 rounded-2xl border border-ivory-300 bg-white p-4 shadow-soft"><Field label="Occasion"><select className={inputClass} name="eventType" value={occasion} onChange={e => setOccasion(e.target.value)}>{occasions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field><Field label="Event title"><input className={inputClass} name="title" value={title} onChange={e=>setTitle(e.target.value)} required minLength={3} placeholder="Vishal & Priya's wedding"/></Field><div className="grid gap-3 sm:grid-cols-2"><Field label="Date"><input className={inputClass} type="date" name="eventDate" value={date} onChange={e=>setDate(e.target.value)} required/></Field><Field label="Time"><input className={inputClass} type="time" name="eventTime"/></Field></div><div className="grid gap-3 sm:grid-cols-2"><Field label="City"><input className={inputClass} name="city" value={city} onChange={e=>setCity(e.target.value)} placeholder="Pathankot"/></Field><Field label="Venue"><input className={inputClass} name="location" placeholder="Venue or address"/></Field></div><Field label="Name"><input className={inputClass} name="brideName" placeholder="Your name" maxLength={120}/></Field><Field label="Welcome note"><textarea className={inputClass} name="welcomeMessage" rows={3} value={note} onChange={e=>setNote(e.target.value)} placeholder="A short note for friends and family..."/></Field><ImageUpload name="uploadedCover" label="Upload your own photo" onChange={setUploadedCover} /></div>
      </section>
      <section data-step="2" className={step === 2 ? "mx-auto max-w-2xl space-y-5" : "hidden"}><div><h2 className="font-serif text-3xl font-semibold">Gifts & privacy</h2><p className="mt-1 text-xs text-muted-foreground">Add gifts now or come back to them later.</p></div><CreationWishlist /><div className="space-y-4 rounded-2xl border border-ivory-300 bg-white p-4 shadow-soft"><div className="flex items-center gap-2"><h3 className="font-serif text-xl">Who can see your page?</h3><button type="button" className="rounded-full p-1 text-burgundy-600 hover:bg-burgundy-100" aria-label="About page visibility" aria-expanded={showVisibilityNote} aria-controls="visibility-note" onClick={() => setShowVisibilityNote(value => !value)}><CircleHelp size={18}/></button></div>{showVisibilityNote && <p id="visibility-note" className="rounded-xl bg-ivory-100 p-3 text-xs leading-5 text-muted-foreground">Public: anyone with your page link can open it. Private: guests need the access code you share with them before they can view the page.</p>}<Field label="Visibility"><select className={inputClass} name="visibility" value={visibility} onChange={e=>setVisibility(e.target.value)}><option value="PUBLIC">Public · anyone with the link</option><option value="PRIVATE">Private · access code required</option></select></Field>{visibility === "PRIVATE" && <Field label="Guest access code"><input className={inputClass} name="accessCode" required minLength={4} maxLength={32}/></Field>}</div></section>
      <section data-step="3" className={step === 3 ? "mx-auto max-w-2xl space-y-5" : "hidden"}><div><h2 className="font-serif text-3xl font-semibold">Preview & publish</h2><p className="mt-1 text-xs text-muted-foreground">One last look before your page goes live.</p></div><div className="overflow-hidden rounded-3xl border border-ivory-300 bg-white shadow-soft"><div className="relative aspect-[16/10]"><img src={uploadedCover || defaultCover} alt="Event preview" className="h-full w-full object-cover"/><div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent"/><div className="absolute bottom-4 left-4 text-white"><p className="text-[10px] uppercase tracking-wider text-gold-200">{date || "Your date"} · {city || "Your city"}</p><h3 className="font-serif text-2xl">{title || "Your celebration"}</h3></div></div><div className="p-5"><p className="text-sm leading-6 text-muted-foreground">{note || "Your guests will see your welcome note here."}</p><div className="mt-4 grid gap-2 text-center text-xs sm:grid-cols-2"><div className="rounded-xl bg-ivory-100 p-3">Gifts can be added anytime</div><div className="rounded-xl bg-ivory-100 p-3">{visibility === "PRIVATE" ? "Private access" : "Shareable page"}</div></div></div></div><p className="text-center text-xs text-muted-foreground">Publishing creates your event and wishlist. You can edit them from your dashboard.</p></section>
      <Notice error>{error}</Notice>
      <div className="sticky bottom-0 -mx-1 flex items-center gap-3 border-t border-ivory-300 bg-ivory-100/95 px-1 py-4 backdrop-blur-sm sm:mx-0 sm:justify-end sm:bg-transparent lg:static lg:mt-6">{step > 1 && <button type="button" className="flex h-11 w-11 items-center justify-center rounded-full border border-ivory-300 bg-white" onClick={() => setStep(step-1)} aria-label="Previous step"><ArrowLeft size={18}/></button>}{step < 3 ? <button type="button" className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-burgundy-600 sm:max-w-60 text-sm font-semibold text-white" onClick={advance}>Continue <ArrowRight size={16}/></button> : <button type="submit" disabled={busy} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-burgundy-600 sm:max-w-60 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Publishing…" : "Publish event"} <Check size={16}/></button>}</div>
    </form>
  </div>;
}
