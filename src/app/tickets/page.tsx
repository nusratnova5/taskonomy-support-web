import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "My tickets", robots: { index: false } };

export default function TicketsPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Tickets />
    </Suspense>
  );
}

async function Tickets() {
  await requireUser("/tickets");
  return (
    <section>
      <h1 className="text-2xl font-bold">My tickets</h1>
      <p className="mt-2 text-muted-foreground">No tickets yet.</p>
    </section>
  );
}
