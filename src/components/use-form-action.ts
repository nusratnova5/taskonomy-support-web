"use client";

import { unstable_rethrow } from "next/navigation";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { ask } from "@/components/ui/ask";
import type { FormAction } from "@/lib/form";

const NOT_SENT = "Could not send. Check your connection and try again.";

/** Runs the action. When it fails, `sent` stays the same: a new one empties the form. */
export function keepingText(action: FormAction): FormAction {
  return async (before, data) => {
    try {
      const result = await action(before, data);
      return result.error ? { ...result, sent: before.sent } : result;
    } catch (error) {
      unstable_rethrow(error);
      return { error: NOT_SENT, sent: before.sent };
    }
  };
}

/** Sends a form to a server action, and keeps what was typed when it fails. Spread `form` on the `<form>`. */
export function useFormAction(action: FormAction, confirm?: string | { question: string; yes?: string; danger?: boolean }) {
  const [state, run, busy] = useActionState(keepingText(action), {});
  /** True after trying to send while a file was still uploading. */
  const [waiting, setWaiting] = useState(false);
  const agreed = async () => {
    if (!confirm) return true;
    const { question, ...options } = typeof confirm === "string" ? { question: confirm } : confirm;
    return ask(question, options);
  };

  const form = {
    /** Only for a form sent before the page was ready. React holds it until then, so it never lands in the address. */
    action: async (data: FormData) => {
      if (await agreed()) startTransition(() => run(data));
    },
    /** Every other send. Done by hand, as React clears the form after an `action`. */
    onSubmit: async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      // Enter can send again while the last message is on its way.
      if (busy) return;
      const element = event.currentTarget;
      const uploading = Boolean(element.querySelector("[data-uploading]"));
      setWaiting(uploading);
      if (uploading) return;
      // Read before asking: the form is no longer the event's target afterwards.
      const data = new FormData(element);
      if (!(await agreed())) return;
      startTransition(() => run(data));
    },
    onReset: (event: FormEvent<HTMLFormElement>) => event.preventDefault(),
  };

  return { state, busy, waiting, form };
}
