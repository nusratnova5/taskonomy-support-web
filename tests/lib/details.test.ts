import { expect, it, vi } from "vitest";
import { closeDetails } from "@/components/ui/details";

it("hands focus back to the button when something in the menu is picked", () => {
  const focus = vi.fn();
  const attributes = new Set(["open"]);
  const details = { removeAttribute: (name: string) => attributes.delete(name), querySelector: (name: string) => (name === "summary" ? { focus } : null) };
  closeDetails({ closest: () => details } as unknown as HTMLElement);
  expect(attributes.has("open")).toBe(false);
  expect(focus).toHaveBeenCalledOnce();
});
