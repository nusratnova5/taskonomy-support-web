"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import type { FormAction } from "@/lib/form";
import { buttonClass } from "./ui/button";
import { useFormAction } from "./use-form-action";

type Props = {
  action: FormAction;
  submit: string;
  /** Shown after success, unless the action sends its own message. */
  done?: string;
  /** Changing it redraws the fields, to show newly saved values. */
  fieldsKey?: string;
  /** Lays the fields and button out in one line. */
  inline?: boolean;
  /** A destructive action: a quiet red button, with the first word shown and the rest read aloud. */
  danger?: boolean;
  /** Asks first; nothing is sent unless the person agrees. */
  confirm?: string;
  /** The page was just reached by saving, or by what this says. */
  saved?: boolean | string;
  /** Takes the place of the form once it is sent, under the message. */
  after?: ReactNode;
  /** The button spans the form's width. */
  full?: boolean;
  /** How tall the button of an `inline` form is. */
  size?: "sm" | "md";
  children: ReactNode;
};

/** Next keeps pages alive between visits; a new visit by link starts with an empty form. */
export function ActionForm(props: Props) {
  const { bfcacheId } = useRouter();
  return <Form key={bfcacheId} {...props} />;
}

/** Outside the component, so it runs once, not on every draw. */
const focus = (box: HTMLElement | null) => box?.focus();

function Form({ action, submit, done, fieldsKey, inline, danger, confirm, saved, after, full, size = "sm", children }: Props) {
  const { state, busy, waiting, form } = useFormAction(action, confirm);

  if (after && state.sent) {
    return (
      // Focused as it appears, so it is read aloud and scrolled to: the button that had the focus is gone.
      <div data-sent tabIndex={-1} ref={focus} className="mt-6 space-y-4 outline-none">
        <p className="text-heading font-semibold">{state.message ?? done}</p>
        {after}
      </div>
    );
  }

  return (
    <form {...form} className={inline ? "flex flex-wrap items-center gap-2" : "space-y-4"}>
      {/* Outside the redrawn fields, so screen readers hear changes and focus stays. An empty line takes no room. */}
      {state.error && <p role="alert" className="text-danger">{state.error}</p>}
      <p role="status" className="empty:m-0">{state.error ? "" : state.sent ? (state.message ?? done) : saved === true ? "Saved." : saved}</p>
      <div key={`${state.sent ?? 0}-${fieldsKey}`} className={inline ? "flex items-center gap-2" : "space-y-4"}>{children}</div>
      {waiting && <p role="alert" className="text-danger">A file is still uploading. Send again when it has finished.</p>}
      {danger ? (
        <button type="submit" disabled={busy} className="rounded-control px-3 py-1 text-sm font-medium text-danger transition-colors duration-[120ms] hover:bg-danger/10 disabled:opacity-60">
          {busy ? "Removing…" : submit.split(" ")[0]}
          <span className="sr-only"> {submit.split(" ").slice(1).join(" ")}</span>
        </button>
      ) : (
        <button type="submit" disabled={busy} className={inline ? buttonClass("secondary", false, size) : buttonClass("primary", full)}>
          {busy ? "Sending…" : submit}
        </button>
      )}
    </form>
  );
}
