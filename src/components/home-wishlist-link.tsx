"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import type { EventType } from "@prisma/client";
import { getPublicEventPath } from "@/lib/utils";

export function HomeWishlistLink({ className }: { className: string }) {
  const { data: session } = useSession();
  const [wishlistPath, setWishlistPath] = useState("/dashboard");
  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    fetch("/api/events", { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then((data: { events?: { eventType: EventType; slug: string }[] } | null) => {
        const event = data?.events?.[0];
        if (event) setWishlistPath(getPublicEventPath(event.eventType, event.slug));
      })
      .catch(() => {});
    return () => controller.abort();
  }, [session]);
  return <Link href={session ? wishlistPath : "/events/new"} className={className}>
    {session ? "See Your Celebration" : "Create Your Wishlist — Free"}
  </Link>;
}
