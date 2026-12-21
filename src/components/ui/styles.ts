/** The type and control styles every page shares. See docs/design-system.md. */

export const pageTitle = "text-title leading-tight font-bold tracking-tight text-balance break-words";
export const sectionTitle = "text-heading font-semibold";
/** The small capitals that label a block in a side panel. */
export const overline = "text-xs font-semibold tracking-wide text-muted-foreground uppercase";

/** A button that is only an icon. Give it `aria-label` and `data-tip`. */
export const iconButton =
  "flex size-8 shrink-0 items-center justify-center rounded-control text-muted-foreground transition-colors duration-[120ms] hover:bg-tint hover:text-foreground disabled:opacity-60";

/** A filled field with no border, for search and inline entry. */
export const quietField = "w-full min-w-0 rounded-field bg-muted px-3 py-1.5 text-sm";

/** A small rounded choice: a filter, a tag, a quick action. */
export const chip = (active = false) =>
  `inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${active ? "bg-tint text-brand" : "bg-muted text-muted-foreground"}`;
