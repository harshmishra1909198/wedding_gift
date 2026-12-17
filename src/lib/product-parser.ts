const SUPPORTED_STORES: Array<{ domain: string; name: string }> = [
  { domain: "amazon.in", name: "Amazon India" },
  { domain: "amzn.in", name: "Amazon India" },
  { domain: "flipkart.com", name: "Flipkart" },
  { domain: "ikea.com", name: "IKEA India" },
  { domain: "myntra.com", name: "Myntra" },
  { domain: "pepperfry.com", name: "Pepperfry" },
  { domain: "fabindia.com", name: "Fabindia" },
  { domain: "nykaa.com", name: "Nykaa" },
  { domain: "tatacliq.com", name: "Tata CLiQ" }
];

export function detectStoreFromUrl(rawUrl: string): {
  valid: boolean;
  storeName: string;
  hostname: string;
  suggestedTitle: string;
} {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { valid: false, storeName: "Unknown", hostname: "", suggestedTitle: "" };
    }
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, "");
    // Block localhost / private IP SSRF targets
    if (
      hostname === "localhost" ||
      hostname.startsWith("127.") ||
      hostname.startsWith("10.") ||
      hostname.startsWith("192.168.") ||
      hostname === "0.0.0.0"
    ) {
      return { valid: false, storeName: "Blocked", hostname, suggestedTitle: "" };
    }

    const store = SUPPORTED_STORES.find((s) => (hostname === s.domain || hostname.endsWith(`.${s.domain}`)));
    const storeName = store?.name ?? hostname;

    // Extract readable slug from URL pathname if available
    const segments = parsed.pathname
      .split("/")
      .filter((seg) => seg && seg.length > 3 && !/^[A-Z0-9]{8,}$/.test(seg) && seg !== "dp" && seg !== "p");
    const slugCandidate = segments[0] ?? "";
    const suggestedTitle = slugCandidate
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .slice(0, 120);

    return { valid: true, storeName, hostname, suggestedTitle };
  } catch {
    return { valid: false, storeName: "Invalid", hostname: "", suggestedTitle: "" };
  }
}
