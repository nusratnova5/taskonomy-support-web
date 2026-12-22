const base =
  "inline-flex items-center justify-center gap-2 rounded-field font-medium transition duration-[120ms] active:scale-[0.98] disabled:opacity-60";

const VARIANT = {
  primary: "bg-brand text-brand-foreground hover:brightness-110",
  secondary: "border border-input bg-surface hover:bg-tint",
  quiet: "text-muted-foreground hover:bg-tint hover:text-foreground",
};

const SIZE = { md: "px-4 py-2.5", sm: "px-3 py-1 text-xs" };

export const buttonClass = (variant: keyof typeof VARIANT = "primary", full = false, size: keyof typeof SIZE = "md") =>
  `${base} ${SIZE[size]} ${VARIANT[variant]}${full ? " w-full" : ""}`;
