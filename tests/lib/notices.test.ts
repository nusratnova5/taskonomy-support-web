import { expect, it } from "vitest";
import { commentMail, customerMail, teamMails } from "@/lib/mail/notices";

const ticket = { id: 7, subject: "BUY CHEAP PILLS", requesterEmail: "v@x.com", requesterId: null as string | null, assignee: null, visibility: "private" as "private" | "public" };

it("repeats nothing a visitor typed", () => {
  const mail = customerMail("received", ticket, "tok");
  expect(mail.subject + mail.text).not.toContain("PILLS");
  expect(mail.text).toContain("/request/tok");
});

it("writes to the assigned agent, or to everyone", () => {
  expect(teamMails("new", ticket, ["a@x.com", "b@x.com"]).map((m) => m.to)).toEqual(["a@x.com", "b@x.com"]);
  expect(teamMails("reply", { ...ticket, assignee: "b@x.com" }, ["a@x.com"]).map((m) => m.to)).toEqual(["b@x.com"]);
});

it("sends the customer to the address that keeps working when their ticket turns private", () => {
  const own = { ...ticket, requesterId: "11111111-1111-4111-8111-111111111111" };
  expect(customerMail("replied", own, undefined, 12).text).toContain("/tickets/7?reply=12#reply-12");
  expect(customerMail("replied", { ...own, visibility: "public" }, undefined, 12).text).toContain("/tickets/7?reply=12#reply-12");
  expect(customerMail("received", { ...own, visibility: "public" }).text).toMatch(/\/tickets\/7\n/);
  expect(customerMail("replied", ticket, "tok", 12).text).toContain("/request/tok?reply=12#reply-12");
});

it("tells another customer about an answer to their reply", () => {
  const mail = commentMail("bob@x.com", { id: 6, subject: "Export" }, 12);
  expect(mail).toMatchObject({ to: "bob@x.com", subject: "New reply to your comment on #6" });
  expect(mail.text).toContain("/community/6?reply=12#reply-12");
});

it("tells the team another customer wrote, without naming anyone", () => {
  const [mail] = teamMails("community", ticket, ["a@x.com"]);
  expect(mail.subject).toBe("Another customer replied on #7: BUY CHEAP PILLS");
  expect(mail.text).toContain("/team/inbox/7");
  expect(mail.text).not.toContain("v@x.com");
});
