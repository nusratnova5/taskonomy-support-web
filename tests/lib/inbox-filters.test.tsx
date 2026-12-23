import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Filters, type Choice } from "@/components/inbox/filters";

const tag = (value: string): Choice => ({ name: "tag", label: "Tag", value, active: true, items: [{ value: "", label: "Any tag" }, { value: "2", label: "Billing" }] });
const names = (value: string) => {
  const html = renderToStaticMarkup(<Filters action="/team/inbox" q="" keep={{}} main={[]} more={[tag(value)]} used={1} clear={null} />);
  return /aria-label="(Tag: [^"]*)"[^>]*><span[^>]*>([^<]*)</.exec(html)?.slice(1);
};

it("writes the chosen filter on its chip", () => expect(names("2")).toEqual(["Tag: Billing", "Billing"]));

// An old link can name a tag that was deleted since.
it("keeps the filter's own name when the choice is gone", () => expect(names("99")).toEqual(["Tag: not found", "Tag"]));
