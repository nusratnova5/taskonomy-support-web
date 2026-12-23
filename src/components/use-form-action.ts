"use client";

import { unstable_rethrow } from "next/navigation";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import type { FormState } from "@/lib/form";

const NOT_SENT = "Could not send. Check your connection and try again.";

type Action = (state: FormState, data: FormData) => Promise<FormState>;

/** Runs the action. When it fails, `sent` stays the same: a new one empties the form. */
export function keepingText(action: Action): Action {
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
export function useFormAction(action: Action, confirm?: string) {
  const [state, run, busy] = useActionState(keepingText(action), {});
  /** True after trying to send while a file was still uploading. */
  const [waiting, setWaiting] = useState(false);
  const agreed = () => !confirm || window.confirm(confirm);

  const form = {
    /** Only for a form sent before the page was ready. React holds it until then, so it never lands in the address. */
    action: (data: FormData) => {
      if (agreed()) run(data);
    },
    /** Every other send. Done by hand, as React clears the form after an `action`. */
    onSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      // Enter can send again while the last message is on its way.
      if (busy || !agreed()) return;
      const uploading = Boolean(event.currentTarget.querySelector("[data-uploading]"));
      setWaiting(uploading);
      if (uploading) return;
      const data = new FormData(event.currentTarget);
      startTransition(() => run(data));
    },
    onReset: (event: FormEvent<HTMLFormElement>) => event.preventDefault(),
  };

  return { state, busy, waiting, form };
}
