const base =
  "inline-flex items-center justify-center gap-2 rounded-field px-4 py-2 font-medium transition duration-[120ms] active:scale-[0.98] disabled:opacity-60";

const VARIANT = {
  primary: "bg-brand text-brand-foreground hover:brightness-110",
  secondary: "border border-input bg-surface hover:bg-tint",
  quiet: "text-muted-foreground hover:bg-tint hover:text-foreground",
};

export const buttonClass = (variant: keyof typeof VARIANT = "primary", full = false) =>
  `${base} ${VARIANT[variant]}${full ? " w-full" : ""}`;
