import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseGuides } from "@/lib/content/parse-guides";
import { slugify } from "@/lib/content/slug";

const source = readFileSync("content/guides.md", "utf8");

describe("parseGuides", () => {
  it("reads every topic and guide in the real file", () => {
    const topics = parseGuides(source);
    expect(topics).toHaveLength(12);
    expect(topics.flatMap((t) => t.guides)).toHaveLength(source.match(/^### /gm)!.length);
  });
  it("uses the id comment as the address and drops it from the text", () => {
    const [{ guides }] = parseGuides("## A\n\n### Sign in\n\n<!-- id: sign-in -->\n\nOpen it.\n");
    expect(guides).toEqual([{ slug: "sign-in", title: "Sign in", body: "Open it." }]);
  });
});

describe("slugify", () => {
  it("makes a clean address", () => expect(slugify("  Password, email & 2FA! ")).toBe("password-email-2fa"));
});
