import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { LocalTime } from "@/components/local-time";
import { Avatar } from "@/components/ui/avatar";
import { pageTitle } from "@/components/ui/styles";

type Props = {
  back?: { href: string; label: string };
  by: string;
  title: string;
  /** A badge. */
  status: ReactNode;
  createdAt: Date;
  topic?: string | null;
};

/** The top of a ticket: who asked, the question's title, and where it stands. */
export function TicketHeader({ back, by, title, status, createdAt, topic }: Props) {
  return (
    <header>
      {back && (
        <Link href={back.href} className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-brand">
          <ArrowLeft aria-hidden className="size-4" />
          {back.label}
        </Link>
      )}
      <p className="flex items-center gap-2.5 text-sm text-muted-foreground">
        <Avatar name={by} className="size-8 text-xs" />
        <span className="min-w-0 break-words">Posted by <span className="font-medium text-foreground">{by}</span></span>
      </p>
      <div className="mt-3 flex items-start gap-4">
        <h1 className={`min-w-0 flex-1 ${pageTitle}`}>{title}</h1>
        <span className="mt-1.5 shrink-0">{status}</span>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Posted <LocalTime iso={createdAt.toISOString()} />
        {topic && ` · ${topic}`}
      </p>
    </header>
  );
}
