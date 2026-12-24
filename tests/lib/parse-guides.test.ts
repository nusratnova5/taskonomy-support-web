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
  it("shows #### headings as main sections of the guide", () => {
    const [{ guides }] = parseGuides("## A\n\n### B\n\nIntro.\n\n#### First\n\n1. Go.\n\n#### Second\n");
    expect(guides[0].body).toBe("Intro.\n\n## First\n\n1. Go.\n\n## Second");
  });
});

describe("the guides", () => {
  const guides = parseGuides(source).flatMap((t) => t.guides);
  it("keep internal terms out of customer help", () => {
    const internal = /\b(RLS|LiveKit|heartbeats?|service workers?|PWA|Progressive Web App|entitle\w*|onboarding|TOTP|OTP|deployment|database|Global Create)\b/i;
    // Link addresses are left out: only the words people read count.
    const words = (body: string) => body.replace(/\]\([^)]*\)/g, "]");
    expect(guides.filter((g) => internal.test(`${g.title} ${words(g.body)}`)).map((g) => g.slug)).toEqual([]);
  });
  it("name no prices", () => {
    expect(guides.filter((g) => /\$\s?\d/.test(g.body)).map((g) => g.slug)).toEqual([]);
  });
  it("have one address each", () => {
    expect(new Set(guides.map((g) => g.slug)).size).toBe(guides.length);
  });
});

describe("slugify", () => {
  it("makes a clean address", () => expect(slugify("  Password, email & 2FA! ")).toBe("password-email-2fa"));
});
