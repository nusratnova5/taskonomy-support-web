import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAgent } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Team area", robots: { index: false } };

export default function AdminPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Queue />
    </Suspense>
  );
}

async function Queue() {
  const agent = await requireAgent();
  return (
    <section>
      <h1 className="text-2xl font-bold">Team area</h1>
      <p className="mt-2 text-muted-foreground">
        Signed in as {agent.email} ({agent.role}). The ticket queue comes in phase 3.
      </p>
      <p className="mt-4">
        <Link href="/admin/content" className="underline">Edit guides, FAQs and topics</Link>
      </p>
    </section>
  );
}
