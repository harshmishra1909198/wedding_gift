import { GuestEvent } from "@/components/guest-event";
import { segmentToEventType } from "@/lib/utils";
import { notFound } from "next/navigation";
export default async function RSVP({ params }: { params: Promise<{ eventType: string; slug: string }> }) { const { eventType, slug } = await params; if (!segmentToEventType(eventType)) notFound(); return <GuestEvent eventType={eventType} slug={slug} rsvpOnly />; }
