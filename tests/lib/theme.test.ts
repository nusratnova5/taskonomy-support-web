import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");

/** The solid oklch() colours of one theme. Dark is `:root`; light overrides it. */
function tokens(theme: "dark" | "light") {
  const block = (selector: string) => css.match(new RegExp(`^${selector} \\{([\\s\\S]*?)^\\}`, "m"))![1];
  const source = block(":root") + (theme === "light" ? block("\\.light") : "");
  const found: Record<string, number[]> = {};
  for (const [, name, l, c, h] of source.matchAll(/--([\w-]+):\s*oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)\s*;/g)) {
    found[name] = [Number(l), Number(c), Number(h)];
  }
  return found;
}

/** WCAG relative luminance of an oklch colour. */
function luminance([L, C, H]: number[]) {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  return (
    0.2126 * clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s) +
    0.7152 * clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s) +
    0.0722 * clamp(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
  );
}

function contrast(one: number[], two: number[]) {
  const [high, low] = [luminance(one), luminance(two)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

describe.each(["dark", "light"] as const)("%s theme", (theme) => {
  const t = tokens(theme);

  it("uses the page colour from the design", () =>
    expect(t.background).toEqual(theme === "dark" ? [0.16, 0.008, 155] : [0.985, 0.003, 150]));

  it("keeps text, links and field borders readable", () => {
    for (const under of [t.background, t.surface]) {
      expect(contrast(t.foreground, under)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t["muted-foreground"], under)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.brand, under)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.danger, under)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.input, under)).toBeGreaterThanOrEqual(3);
    }
    expect(contrast(t["brand-foreground"], t.brand)).toBeGreaterThanOrEqual(4.5);
  });
});
