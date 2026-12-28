/** The type and control styles every page shares. See docs/design-system.md. */

export const pageTitle = "text-title leading-tight font-bold lg:text-[2.5rem] tracking-tight text-balance break-words";
/** A larger title, for a page that opens with a headline and sits wide. */
export const heroTitle = "text-title leading-tight font-bold tracking-tight text-balance break-words sm:text-display";
/** The space above each section of a page. */
export const sectionGap = "mt-14 sm:mt-20";
export const sectionTitle = "text-xl font-semibold tracking-tight sm:text-2xl";
/** The small capitals that label a block in a side panel. */
export const overline = "text-xs font-semibold tracking-wide text-muted-foreground uppercase";

/** The card an account or contact form sits in: one hairline, a soft lift, room to breathe. */
export const formPanel = "mx-auto w-full rounded-panel border border-border bg-surface p-6 shadow-sm sm:p-8";
/** The quiet line under a form title. */
export const formLead = "mt-2 text-muted-foreground";
/** A link inside a paragraph: the text keeps its colour and carries a thin line, so a sentence stays easy to read. On hover both turn brand green; the line a little paler, as thin text looks paler than a solid line of the same colour. */
export const textLink = "underline decoration-input decoration-1 underline-offset-4 transition-colors duration-[120ms] hover:text-brand hover:decoration-brand/70";
/** A key on the keyboard, in a sentence. */
export const key = "rounded-control border border-border bg-muted px-1 font-mono text-sm";
/** An inline link: brand coloured, underlined only on hover. */
export const link = "font-medium text-brand underline-offset-4 hover:underline";

/** A box that is a link: one hairline, and the line and a tint on hover. Give it its own padding. */
export const cardLink = "rounded-panel border border-border transition-colors duration-[120ms] hover:border-input hover:bg-tint";

/** A button that is only an icon. Give it `aria-label` and `data-tip`. */
export const iconButton =
  "flex size-8 shrink-0 items-center justify-center rounded-control text-muted-foreground transition-colors duration-[120ms] hover:bg-tint hover:text-foreground disabled:opacity-60";

/** An icon with its name beside it, in a toolbar. */
export const toolButton =
  "inline-flex h-8 shrink-0 items-center gap-2 rounded-control px-2 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors duration-[120ms] hover:bg-tint hover:text-foreground disabled:opacity-60";

/** One line of a menu: a link or a button. Tall enough for a thumb on small screens. */
export const menuItem = "block w-full whitespace-nowrap rounded-control px-3 py-2 text-left max-lg:py-3 transition-colors duration-[120ms] hover:bg-tint";

/** A filled field with no border, for search and inline entry. */
export const quietField = "w-full min-w-0 rounded-field bg-muted px-3 py-2 text-sm";

/** A small rounded choice: a filter, a tag, a quick action. */
export const chip = (active = false, large = false) =>
  `inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium ${large ? "min-h-10 px-4 text-sm sm:min-h-9 sm:px-3 sm:text-[0.8125rem]" : "min-h-8 text-xs"} ${active ? "bg-tint text-brand" : "bg-muted text-muted-foreground"}`;
