import { connection } from "next/server";
import { status } from "@/lib/content/cached";
import { headline } from "@/lib/status/states";

const DOT = { operational: "bg-brand", degraded: "bg-warning", down: "bg-danger" };

/** The words are for screen readers; the status page carries them for everyone. */
export async function StatusDot() {
  await connection();
  // The header is on every page, so a failed read must not take the page with it.
  const current = await status().catch(() => null);
  if (!current?.components.length) return null;
  return (
    <>
      <span aria-hidden className={`size-2 rounded-full ${DOT[current.overall]}`} />
      <span className="sr-only">({headline(current.overall, current.active.length)})</span>
    </>
  );
}
