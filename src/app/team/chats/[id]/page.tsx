import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChatsView } from "@/components/chat/chats-view";
import { rowId } from "@/lib/form";

export const metadata: Metadata = { title: "Chat (team)", robots: { index: false } };

export default function TeamChatPage({ params, searchParams }: PageProps<"/team/chats/[id]">) {
  return (
    <Suspense fallback={<p className="p-4">Loading…</p>}>
      <Chat params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Chat({ params, searchParams }: PageProps<"/team/chats/[id]">) {
  const id = rowId.safeParse((await params).id);
  if (!id.success) notFound();
  return <ChatsView searchParams={searchParams} chatId={id.data} />;
}
