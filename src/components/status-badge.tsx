import { COMPONENT_LABEL, type ComponentState } from "@/lib/status/states";

const DOT: Record<ComponentState, string> = { operational: "bg-brand", degraded: "bg-warning", down: "bg-danger" };

/** The word carries the meaning; the colour only helps. */
export function StatusBadge({ state }: { state: ComponentState }) {
  return (
    <span className="flex shrink-0 items-center gap-2">
      <span aria-hidden className={`size-2.5 rounded-full ${DOT[state]}`} />
      {COMPONENT_LABEL[state]}
    </span>
  );
}
