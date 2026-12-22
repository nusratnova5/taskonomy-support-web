import { expect, it } from "vitest";
import { maskContact } from "@/lib/chat/mask";

it("masks emails and phone numbers", () => {
  expect(maskContact("mail a.b@x.com or call +1 (555) 123-4567")).toBe("mail [email] or call [phone]");
  expect(maskContact("0044 20 7946 0958 / jo+tag@sub.example.co.uk")).toBe("[phone] / [email]");
});

it("leaves ordinary numbers alone", () => {
  expect(maskContact("ticket 4021, 3 files, 12 users")).toBe("ticket 4021, 3 files, 12 users");
});
