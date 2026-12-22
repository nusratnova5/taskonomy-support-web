import type { FocusEvent, KeyboardEvent } from "react";

/** Handlers that make a `<details>` behave as a dropdown: Escape and moving focus away both close it. */
export const dismiss = {
  onKeyDown(event: KeyboardEvent<HTMLDetailsElement>) {
    if (event.key !== "Escape") return;
    event.currentTarget.removeAttribute("open");
    event.currentTarget.querySelector("summary")?.focus();
  },
  onBlur(event: FocusEvent<HTMLDetailsElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.removeAttribute("open");
  },
};

/** Closes the dropdown that contains the element, once something in it is picked. */
export const closeDetails = (element: HTMLElement) => element.closest("details")?.removeAttribute("open");
