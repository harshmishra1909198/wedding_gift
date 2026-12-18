import { GuestEvent } from "@/components/guest-event";
import { segmentToEventType } from "@/lib/utils";
import { notFound } from "next/navigation";
export const metadata = { title: "Celebrate together | BookMyTohfa", robots: { index: false, follow: false } };
export default async function PublicEvent({ params }: { params: Promise<{ eventType: string; slug: string }> }) { const { eventType, slug } = await params; if (!segmentToEventType(eventType)) notFound(); return <GuestEvent eventType={eventType} slug={slug} />; }
