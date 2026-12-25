import { expect, it } from "vitest";
import { intro } from "@/lib/content/intro";

it("takes the first paragraph of text, without marks", () => {
  expect(intro("A project holds the **tasks**, files and [budget](/x).\n\nSecond.")).toBe("A project holds the tasks, files and budget.");
});
it("skips headings, pictures, tables and lists", () => {
  expect(intro("## Title\n\n![shot](/a.webp)\n\n| a | b |\n| - | - |\n\n1. Open it.\n\nEvery person has one role.")).toBe("Every person has one role.");
});
it("ends at a sentence, or else a word", () => {
  expect(intro("One short sentence here. Then a second sentence that runs on and on past the limit we set.", 60)).toBe("One short sentence here.");
  expect(intro("a very long line with no full stop at all that just keeps on going and going", 30)).toMatch(/…$/);
});
it("gives nothing for a guide without text", () => expect(intro("## Only a heading")).toBe(""));
