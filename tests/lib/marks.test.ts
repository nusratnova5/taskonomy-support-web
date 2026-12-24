import { expect, it } from "vitest";
import { mark, withPicture } from "@/lib/content/marks";

const at = (text: string, chosen = "") => {
  const from = chosen ? text.indexOf(chosen) : text.length;
  return { text, from, to: from + chosen.length };
};
const selected = ({ text, from, to }: { text: string; from: number; to: number }) => text.slice(from, to);

it("marks what is selected", () => {
  expect(mark("bold", at("Select Save now", "Save")).text).toBe("Select **Save** now");
  expect(mark("link", at("See pricing", "pricing")).text).toBe("See [pricing](https://)");
});

it("marks whole lines", () => {
  expect(mark("steps", at("Do this:\nOpen it\nSave it", "pen it\nSave")).text).toBe("Do this:\n1. Open it\n2. Save it");
  expect(mark("heading", at("Intro\nSteps", "te")).text).toBe("Intro\n## Steps");
});

it("adds an example, selected to type over, when nothing is", () => {
  const next = mark("bold", at("Hi "));
  expect(next.text).toBe("Hi **bold text**");
  expect(selected(next)).toBe("bold text");
  expect(selected(mark("list", at("")))).toBe("List item");
});

it("puts a picture on its own line, with its description selected", () => {
  const next = withPicture(at("First line\nmore"), "/api/pictures/1");
  expect(next.text).toBe("First line\nmore\n\n![Describe the picture](/api/pictures/1)\n\n");
  expect(selected(next)).toBe("Describe the picture");
});
