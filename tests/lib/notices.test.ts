import { expect, it } from "vitest";
import { commentMail, customerMail, quoted, teamMails } from "@/lib/mail/notices";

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

it("sends a new ticket to the support admin alone, once", () => {
  const mails = teamMails("new", ticket, ["a@x.com", "b@x.com"], "support@taskonomy.app");
  expect(mails.map((m) => m.to)).toEqual(["support@taskonomy.app"]);
  expect(mails[0].subject).toBe("New ticket #7: BUY CHEAP PILLS");
});

it("tells an agent a ticket was assigned to them, and nobody else", () => {
  const mails = teamMails("assigned", { ...ticket, assignee: "dee@x.com" }, ["a@x.com"], "support@taskonomy.app");
  expect(mails.map((m) => m.to)).toEqual(["dee@x.com"]);
  expect(mails[0].subject).toBe("Ticket #7 was assigned to you: BUY CHEAP PILLS");
  expect(mails[0].text).not.toContain("v@x.com");
});

it("sends replies to the assigned agent, not the support admin, and never twice to one address", () => {
  expect(teamMails("reply", { ...ticket, assignee: "dee@x.com" }, [], "support@taskonomy.app").map((m) => m.to)).toEqual(["dee@x.com"]);
  expect(teamMails("reply", ticket, ["a@x.com", "A@x.com"]).map((m) => m.to)).toEqual(["a@x.com"]);
});

it("adds a designed version that escapes what it shows, with the same link as the plain text", () => {
  const nasty = { ...ticket, subject: "<script>alert(1)</script>", assignee: "dee@x.com" };
  const [mail] = teamMails("reply", nasty, []);
  expect(mail.html).toContain("Open ticket");
  expect(mail.html).toContain("/team/inbox/7");
  expect(mail.html).not.toContain("<script>");
  expect(mail.html).toContain("&lt;script&gt;");
  expect(customerMail("received", ticket, "tok").html).toContain("/request/tok");
  expect(customerMail("received", ticket, "tok").html).not.toContain("PILLS");
});

it("shows a team reply to the customer and a customer's reply to the team, cut when long", () => {
  const own = { ...ticket, requesterId: "11111111-1111-4111-8111-111111111111" };
  const mail = customerMail("replied", own, undefined, 3, quoted("Dee Rahman", "Try <b>exporting</b> again.", "agent"));
  expect(mail.text).toContain("Reply from Dee:\nTry <b>exporting</b> again.");
  expect(mail.html).toContain("Try &lt;b&gt;exporting&lt;/b&gt; again.");
  const [team] = teamMails("reply", ticket, ["a@x.com"], undefined, quoted("ann@x.com", "x".repeat(3000), "customer"));
  expect(team.text).toContain("(Continued on the website.)");
  expect(team.text.length).toBeLessThan(1800);
  expect(team.text).toContain("Reply from the customer:");
  expect(quoted("dee@taskonomy.app", "hi", "agent").from).toBe("Reply from the Taskonomy team");
  expect(customerMail("replied", own).text).not.toContain("Reply from");
});

it("gives every customer email one button to the ticket, and says email is for notices only", () => {
  const own = { ...ticket, requesterId: "11111111-1111-4111-8111-111111111111" };
  for (const event of ["received", "replied", "solved", "reopened"] as const) {
    const mail = customerMail(event, own, undefined, 12);
    expect(mail.html).toContain("View &amp; Reply to Ticket");
    expect(mail.html).toContain('href="http://localhost:3000/tickets/7');
    expect(mail.text).toContain("View & reply to your ticket:\nhttp://localhost:3000/tickets/7");
    expect(mail.text).toContain("Replies sent to this email are not added to your ticket.");
    expect(mail.html).not.toContain("View your request");
  }
  // A visitor has no account: their button opens their private page, where the reply box is.
  expect(customerMail("replied", ticket, "tok", 12).html).toContain("/request/tok?reply=12#reply-12");
});

it("sends anything on a ticket nobody has to the support admin, and to the team only while none is set", () => {
  for (const event of ["new", "reply", "community", "customerSolved"] as const) {
    expect(teamMails(event, ticket, ["a@x.com", "b@x.com"], "support@taskonomy.app").map((m) => m.to)).toEqual(["support@taskonomy.app"]);
    expect(teamMails(event, ticket, ["a@x.com", "b@x.com"]).map((m) => m.to)).toEqual(["a@x.com", "b@x.com"]);
    expect(teamMails(event, { ...ticket, assignee: "dee@x.com" }, ["a@x.com"], "support@taskonomy.app").map((m) => m.to)).toEqual(event === "new" ? ["support@taskonomy.app"] : ["dee@x.com"]);
  }
});

it("tells the customer a ticket was reopened or closed, and a closed one cannot be replied to", () => {
  const own = { ...ticket, requesterId: "11111111-1111-4111-8111-111111111111" };
  const reopened = customerMail("reopened", own);
  expect(reopened.subject).toBe("Your request #7 was reopened");
  expect(reopened.html).toContain("View &amp; Reply to Ticket");
  const closed = customerMail("closed", own);
  expect(closed.subject).toBe("Your request #7 was closed");
  expect(closed.html).toContain(">View Ticket<");
  expect(closed.html).not.toContain("Reply to Ticket");
  expect(closed.text).not.toContain("To reply, use");
});

it("tells whoever had a ticket that it moved, and to whom", () => {
  const [mail] = teamMails("unassigned", { ...ticket, assignee: "dee@x.com" }, ["a@x.com"], "support@taskonomy.app", undefined, "old@x.com");
  expect(mail.to).toBe("old@x.com");
  expect(mail.subject).toBe("Ticket #7 was reassigned: BUY CHEAP PILLS");
  expect(mail.html).toContain("Now assigned to");
  expect(mail.html).toContain("dee@x.com");
  expect(teamMails("unassigned", ticket, ["a@x.com"], undefined, undefined, undefined)).toEqual([]);
});
