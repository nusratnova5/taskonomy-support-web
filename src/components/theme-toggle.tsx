"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const CHOICES = [
  { value: "system", label: "System theme", Icon: Monitor },
  { value: "light", label: "Light theme", Icon: Sun },
  { value: "dark", label: "Dark theme", Icon: Moon },
];

const never = () => () => {};

export function ThemeToggle({ side }: { side?: "top" | "right" }) {
  const { theme, setTheme } = useTheme();
  // The saved choice is only known in the browser.
  const mounted = useSyncExternalStore(never, () => true, () => false);
  return (
    <div role="group" aria-label="Theme" className="flex w-fit gap-0.5 rounded-field border border-border p-0.5">
      {CHOICES.map(({ value, label, Icon }) => {
        const chosen = mounted && theme === value;
        return (
          <button
            key={value}
            type="button"
            aria-label={label}
            data-tip={label}
            data-tip-side={side}
            aria-pressed={chosen}
            onClick={() => setTheme(value)}
            className={`rounded-control p-1.5 transition-colors duration-[120ms] hover:bg-tint ${chosen ? "bg-tint text-brand" : "text-muted-foreground"}`}
          >
            <Icon aria-hidden className="size-4" />
          </button>
        );
      })}
    </div>
  );
}
