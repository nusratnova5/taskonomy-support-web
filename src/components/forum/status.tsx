import { Badge } from "@/components/ui/badge";
import { askerLabel, PUBLIC_STATUS_LABEL, type PublicStatus } from "@/lib/forum/public";

export function PublicStatusBadge({ status, mine }: { status: PublicStatus; mine: boolean }) {
  return <Badge tone={status === "closed" || status === "open" ? "neutral" : "brand"}>{mine ? askerLabel(status) : PUBLIC_STATUS_LABEL[status]}</Badge>;
}
