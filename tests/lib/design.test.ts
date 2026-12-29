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

// The two sizes written out are the page title at 40px and the large chip at 13px, both in the shared styles.
it("uses named text sizes", () => expect(breaking(/text-\[\d/, ["components/ui/styles.ts"])).toEqual([]));
// `text-lg` is the lead line under a title, `text-2xl` a section title, `text-5xl` the home page title.
it("uses only the text sizes of the scale", () => expect(breaking(/(?<![\w-])text-(?:[34]xl|[6-9]xl)\b/)).toEqual([]));
it("uses the three corner sizes, or a full round", () =>
  expect(breaking(/rounded(-[trblse]{1,2})?-(\[|sm\b|md\b|lg\b|xl\b|\dxl\b)/)).toEqual([]));
/** 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 80 and 96px, with 2, 6, 10 and 14px for fine adjustments such as the padding that enlarges a link's hit area. */
const OFF_SCALE = /(?<![\w-])-?(?:p|m|gap|space|scroll-m|scroll-p)[trblxyse]?(?:-[xy])?-(?!(?:0|0\.5|1|1\.5|2|2\.5|3|3\.5|4|5|6|8|10|12|14|16|20|24|px|auto)(?![\w.\/-]))(?:\[|\d)/;
it("spaces everything on the scale", () => expect(breaking(OFF_SCALE)).toEqual([]));
// The picture shown when a link is shared, the address bar colour and the emails are drawn outside the page, where the tokens do not reach, so their colours are written out.
it("takes colours from the tokens", () => expect(breaking(/oklch\(|#[0-9a-fA-F]{6}\b/, ["app/opengraph-image.tsx", "app/layout.tsx", "lib/mail/layout.ts"])).toEqual([]));
it("writes the page title style in one place", () => expect(breaking(/text-title/, ["components/ui/styles.ts"])).toEqual([]));

/** The opening tags of one element, with their file, also when they span lines or hold an arrow function. */
const tags = (name: string) =>
  files.flatMap((file) => [...readFileSync(`src/${file}`, "utf8").matchAll(new RegExp(`^\\s*<${name}\\b[\\s\\S]*?className="([^"]*)"`, "gm"))].map((match) => ({ file, className: match[1] })));
const count = (name: string) => files.reduce((sum, file) => sum + [...readFileSync(`src/${file}`, "utf8").matchAll(new RegExp(`^\\s*<${name}\\b`, "gm"))].length, 0);

it("opens and closes everything smoothly", () => {
  for (const [name, rule] of [["details", /\b(fold|pop)\b/], ["dialog", /\b(panel|drawer)\b/]] as const) {
    expect(tags(name)).toHaveLength(count(name));
    expect(tags(name).filter((tag) => !rule.test(tag.className))).toEqual([]);
  }
});
/** The smallest phones leave 18rem between the page's edges. `min(20rem,100%)` is fine: it shrinks. */
it("has no column that is wider than a small phone", () => expect(breaking(/minmax\((?:19|[2-9]\d)rem/)).toEqual([]));
it("never flashes a loading line", () => expect(breaking(/<p(?![^>]*\blate\b)[^>]*>Loading…/)).toEqual([]));

it("calls each thing by one name", () =>
  expect(breaking(/[Oo]pen a (new )?ticket|[Hh]elp cent(re|er)|label: "Guides"|[Gg]et help<|["(]Changelog/)).toEqual([]));
