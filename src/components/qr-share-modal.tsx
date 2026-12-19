"use client";

import { useState } from "react";
import { QrCode, Copy, Check, Share2, Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildWhatsAppShareUrl } from "@/lib/utils";

export function QrShareModal({
  eventId,
  eventTitle,
  publicUrl
}: {
  eventId: string;
  eventTitle: string;
  publicUrl: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareText = `You're invited to celebrate ${eventTitle}! View our digital invite & optional wishlist here: ${publicUrl}`;
  const whatsappHref = buildWhatsAppShareUrl(shareText);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          <QrCode className="h-4 w-4 text-burgundy-600" />
          QR & Share
        </Button>
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
          <Button size="sm" variant="gold">
            <Share2 className="h-4 w-4" />
            WhatsApp Share
          </Button>
        </a>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-ivory-300 bg-ivory-50 p-6 shadow-card">
            <div className="flex items-center justify-between border-b border-ivory-200 pb-3">
              <h3 className="font-serif text-lg font-semibold text-burgundy-800">
                Share {eventTitle}
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-ivory-200"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 flex flex-col items-center gap-4">
              <div className="rounded-2xl border border-gold-400/50 bg-white p-3 shadow-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/events/${eventId}/qr?format=svg`}
                  alt={`QR code for ${eventTitle}`}
                  className="h-48 w-48"
                />
              </div>

              <div className="flex w-full items-center gap-2 rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs text-burgundy-800">
                <span className="flex-1 truncate">{publicUrl}</span>
                <button
                  type="button"
                  onClick={copyLink}
                  className="inline-flex items-center gap-1 font-semibold text-burgundy-600 hover:text-burgundy-800"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>

              <div className="grid w-full gap-2 min-[400px]:grid-cols-2">
                <a href={`/api/events/${eventId}/qr?format=png`} download={`${eventId}-qr.png`}>
                  <Button variant="outline" className="w-full">
                    <Download className="h-4 w-4" />
                    Download PNG
                  </Button>
                </a>
                <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                  <Button variant="gold" className="w-full">
                    <Share2 className="h-4 w-4" />
                    WhatsApp
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
