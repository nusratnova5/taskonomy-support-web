import { expect, it } from "vitest";
import { plainText } from "@/lib/mail/plain";

it("turns what the text box writes into plain words", () => {
  const md = "## Steps\n\nOpen **Settings** and click [Export](https://x.com/e).\n\n- one\n- two\n\n1. first\n2. second\n\n![The button](https://x.com/p.png)\n\nUse `npm run x` now.";
  expect(plainText(md)).toBe("Steps\n\nOpen Settings and click Export (https://x.com/e).\n\n• one\n• two\n\n1. first\n2. second\n\n[Picture: The button]\n\nUse npm run x now.");
});

it("leaves ordinary text alone, including stars in maths and bare links", () => {
  expect(plainText("2 * 3 * 4 and https://x.com/a_b_c")).toBe("2 * 3 * 4 and https://x.com/a_b_c");
  expect(plainText("[https://x.com](https://x.com)")).toBe("https://x.com");
});
