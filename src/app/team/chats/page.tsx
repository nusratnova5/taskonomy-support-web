import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatsView } from "@/components/chat/chats-view";

export const metadata: Metadata = { title: "Chats (team)", robots: { index: false } };

export default function ChatsPage({ searchParams }: PageProps<"/team/chats">) {
  return (
    <Suspense fallback={<p className="p-4">Loading…</p>}>
      <ChatsView searchParams={searchParams} />
    </Suspense>
  );
}
