const base =
  "inline-flex items-center justify-center gap-2 rounded-field font-medium transition duration-[120ms] active:scale-[0.98] disabled:opacity-60";

const VARIANT = {
  primary: "bg-brand text-brand-foreground hover:brightness-110",
  secondary: "border border-input bg-surface hover:bg-tint",
  quiet: "text-muted-foreground hover:bg-tint hover:text-foreground",
};

/** 40px and 32px tall, whatever the text size around them. */
const SIZE = { md: "min-h-10 px-4 py-1 pointer-coarse:min-h-11", sm: "min-h-8 px-3 py-1 text-xs" };

export const buttonClass = (variant: keyof typeof VARIANT = "primary", full = false, size: keyof typeof SIZE = "md") =>
  `${base} ${SIZE[size]} ${VARIANT[variant]}${full ? " w-full" : ""}`;
