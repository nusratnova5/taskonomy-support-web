import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((file) => /\.tsx?$/.test(file));

/** Lines that break a rule, as "file:line". */
function breaking(rule: RegExp, except: string[] = []) {
  return files
    .filter((file) => !except.includes(file))
    .flatMap((file) =>
      readFileSync(`src/${file}`, "utf8")
        .split("\n")
        .flatMap((line, i) => (rule.test(line) ? [`${file}:${i + 1}`] : [])),
    );
}

it("uses named text sizes", () => expect(breaking(/text-\[\d/)).toEqual([]));
it("uses the three corner sizes, or a full round", () =>
  expect(breaking(/rounded(-[trblse]{1,2})?-(\[|sm\b|md\b|lg\b|xl\b|\dxl\b)/)).toEqual([]));
it("takes colours from the tokens", () => expect(breaking(/oklch\(|#[0-9a-fA-F]{6}\b/)).toEqual([]));
it("writes the page title style in one place", () => expect(breaking(/text-title/, ["components/ui/styles.ts"])).toEqual([]));
