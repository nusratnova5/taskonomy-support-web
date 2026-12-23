import { Badge } from "@/components/ui/badge";
import { PUBLIC_STATUS_LABEL, type PublicStatus } from "@/lib/forum/public";

export function PublicStatusBadge({ status }: { status: PublicStatus }) {
  return <Badge tone={status === "closed" || status === "open" ? "neutral" : "brand"}>{PUBLIC_STATUS_LABEL[status]}</Badge>;
}
