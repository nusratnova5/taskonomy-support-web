import { expect, it } from "vitest";
import { customerMail, teamMails } from "@/lib/mail/notices";

const ticket = { id: 7, subject: "BUY CHEAP PILLS", requesterEmail: "v@x.com", requesterId: null, assignee: null };

it("repeats nothing a visitor typed", () => {
  const mail = customerMail("received", ticket, "tok");
  expect(mail.subject + mail.text).not.toContain("PILLS");
  expect(mail.text).toContain("/request/tok");
});

it("writes to the assigned agent, or to everyone", () => {
  expect(teamMails("new", ticket, ["a@x.com", "b@x.com"]).map((m) => m.to)).toEqual(["a@x.com", "b@x.com"]);
  expect(teamMails("reply", { ...ticket, assignee: "b@x.com" }, ["a@x.com"]).map((m) => m.to)).toEqual(["b@x.com"]);
});
