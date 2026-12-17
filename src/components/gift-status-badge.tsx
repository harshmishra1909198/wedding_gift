import { GiftStatus } from "@prisma/client";
import { Badge } from "@/components/ui/badge";

const STATUS_MAP: Record<
  GiftStatus,
  { label: string; variant: "success" | "warning" | "info" | "gold" | "muted" | "default" }
> = {
  AVAILABLE: { label: "Available", variant: "success" },
  RESERVED: { label: "Reserved", variant: "warning" },
  PARTIALLY_FUNDED: { label: "Partially Funded", variant: "gold" },
  FULLY_FUNDED: { label: "Fully Funded", variant: "info" },
  PURCHASED: { label: "Purchased", variant: "default" },
  RECEIVED: { label: "Received", variant: "muted" }
};

export function GiftStatusBadge({ status }: { status: GiftStatus }) {
  const cfg = STATUS_MAP[status] ?? { label: status, variant: "muted" as const };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
