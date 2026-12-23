import { buttonClass } from "./ui/button";

const control = "block w-full rounded-field border border-input bg-surface min-h-11 px-3 py-2 transition duration-[120ms] placeholder:text-muted-foreground hover:border-muted-foreground focus-visible:border-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-tint";
export const field = `mt-2 ${control}`;
/** The closed face of a custom list: the same box as a field, with room for the arrow. */
export const selectFace = `${control} flex items-center justify-between gap-2 text-left`;
export const button = buttonClass("primary", true);
