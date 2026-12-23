"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useBrowserValue } from "@/components/use-browser-value";

const CHOICES = [
  { value: "light", label: "Light theme", Icon: Sun },
  { value: "dark", label: "Dark theme", Icon: Moon },
];

/** One button that changes to the other theme, for the header. It shows the theme it leads to. */
export function ThemeButton() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      type="button"
      aria-label="Switch theme"
      data-tip="Switch theme"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="flex size-10 items-center justify-center rounded-control text-muted-foreground transition-colors duration-[120ms] hover:bg-tint hover:text-foreground"
    >
      {/* Chosen by the page's own class, so the right one shows before the script has loaded. */}
      <Moon aria-hidden className="hidden size-4 [.light_&]:block" />
      <Sun aria-hidden className="size-4 [.light_&]:hidden" />
    </button>
  );
}

/** Both themes side by side, for the menus and the team area. */
export function ThemeToggle({ side }: { side?: "top" | "right" }) {
  const { resolvedTheme, setTheme } = useTheme();
  // The saved choice is only known in the browser.
  const mounted = useBrowserValue(() => true, () => false);
  return (
    <div role="group" aria-label="Theme" className="flex h-10 w-fit gap-1 rounded-field border border-border p-1">
      {CHOICES.map(({ value, label, Icon }) => {
        const chosen = mounted && resolvedTheme === value;
        return (
          <button
            key={value}
            type="button"
            aria-label={label}
            data-tip={label}
            data-tip-side={side}
            aria-pressed={chosen}
            onClick={() => setTheme(value)}
            className={`flex items-center rounded-control px-2 transition-colors duration-[120ms] hover:bg-tint ${chosen ? "bg-tint text-brand" : "text-muted-foreground"}`}
          >
            <Icon aria-hidden className="size-4" />
          </button>
        );
      })}
    </div>
  );
}
