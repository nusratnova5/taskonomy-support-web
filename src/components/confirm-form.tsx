"use client";

import type { ReactNode } from "react";
import { ask } from "@/components/ui/ask";

type Props = { action: (data: FormData) => Promise<void>; question: string; className?: string; children: ReactNode };

/** A form for something that cannot be undone: it asks first. */
export function ConfirmForm({ action, question, className, children }: Props) {
  // Asked here, not in `onSubmit`: that is skipped when the button is pressed before the page is ready.
  async function agreed(data: FormData) {
    if (await ask(question, { yes: "Delete", danger: true })) await action(data);
  }

  return <form action={agreed} className={className}>{children}</form>;
}
