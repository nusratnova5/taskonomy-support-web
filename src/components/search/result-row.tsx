import type { Hit } from "@/db/search";
import { Badge } from "@/components/ui/badge";

const KIND: Record<Hit["kind"], string> = { guide: "Guide", faq: "FAQ", question: "Question", page: "Page" };

export function ResultRow({ hit, snippet = false }: { hit: Hit; snippet?: boolean }) {
  return (
    <span className="block min-w-0 break-words">
      <span className="block font-medium">{hit.title}</span>
      {snippet && (
        <span className="mt-1 block text-sm text-muted-foreground">
          {hit.snippet.map((piece, index) => (piece.match ? <mark key={index} className="bg-transparent font-semibold text-foreground">{piece.text}</mark> : piece.text))}
        </span>
      )}
      <span className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Badge tone={hit.kind === "faq" || hit.kind === "question" ? "neutral" : "brand"}>{KIND[hit.kind]}</Badge>
        {hit.topic}
      </span>
    </span>
  );
}
