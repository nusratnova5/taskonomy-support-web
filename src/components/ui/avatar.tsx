import { initials } from "@/lib/tickets/thread";

export function Avatar({ name, className = "size-7 text-[0.6875rem]" }: { name: string; className?: string }) {
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full bg-tint font-semibold text-brand ${className}`}>
      {initials(name)}
    </span>
  );
}
