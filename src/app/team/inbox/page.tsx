import type { Metadata } from "next";
import { Suspense } from "react";
import { Inbox } from "@/components/inbox/inbox";

export const metadata: Metadata = { title: "Team inbox", robots: { index: false } };

export default function InboxPage({ searchParams }: PageProps<"/team/inbox">) {
  return (
    <Suspense fallback={<p className="p-4 late">Loading…</p>}>
      <Inbox searchParams={searchParams} />
    </Suspense>
  );
}
