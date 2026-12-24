import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { threadTitle } from "@/lib/forum/group";
import { askerLabel, publicStatus, PUBLIC_STATUS_LABEL } from "@/lib/forum/public";
import { canEmail } from "@/lib/mail/send";
import { emptyInbox } from "@/lib/tickets/inbox";
import { handOverQuestion, STATUS_LABEL, TEAM_STATUS_LABEL } from "@/lib/tickets/rules";

vi.mock("@/app/team/actions", () => ({}));
const { Conversation } = await import("@/components/conversation");

it("uses the same words in My tickets and on the ticket, public or private", () => {
  for (const status of ["open", "waiting", "solved"] as const) {
    expect(askerLabel(publicStatus({ status, solvedAt: null }))).toBe(STATUS_LABEL[status]);
  }
  // Other readers are not waiting for our team, and the team still reads its own words.
  expect(PUBLIC_STATUS_LABEL.open).toBe("No answer yet");
  expect(TEAM_STATUS_LABEL.waiting).toBe("Waiting for customer");
});

it("does not call a finished question unanswered", () => {
  expect([threadTitle(0, false), threadTitle(0, true), threadTitle(1, false), threadTitle(2, true)]).toEqual(["No answer yet", "No replies", "1 reply", "2 replies"]);
});

it("tells an agent who sees only their own tickets why the inbox is empty", () => {
  expect(emptyInbox(false, "all")).toBe("No tickets here.");
  expect(emptyInbox(false, "assigned")).toMatch(/only see tickets assigned to you/);
  expect(emptyInbox(false, "assigned", "unread")).toBe("You have read everything.");
  for (const scope of ["all", "assigned"] as const) expect(emptyInbox(true, scope)).toMatch(/Clear the filters/);
});

it("asks before an agent gives away tickets they could not open again", () => {
  expect(handOverQuestion(1, "Nusrat")).toMatch(/^Give this ticket to Nusrat\? .* open it again/);
  expect(handOverQuestion(1, null)).toMatch(/^Leave this ticket with nobody\?/);
  expect(handOverQuestion(3, "Nusrat")).toMatch(/^Give these 3 tickets to Nusrat\? .* open them again/);
});

it("promises an email only when one can be sent", () => {
  expect(canEmail({ SMTP_URL: "smtp://x", MAIL_FROM: "a@x.com" })).toBe(true);
  expect([canEmail({}), canEmail({ SMTP_URL: "smtp://x" }), canEmail({ SMTP_URL: "", MAIL_FROM: "a@x.com" })]).toEqual([false, false, false]);
});

it("marks the team's replies in the inbox", () => {
  const message = (authorKind: "customer" | "agent", internal = false) => ({ id: 1, authorKind, authorName: "Sam", body: "Hi", internal, parentId: null, removedAt: null, createdAt: new Date(0), likes: 0, files: [] });
  const html = (m: ReturnType<typeof message>) => renderToStaticMarkup(<Conversation messages={[m]} isPublic={false} />);
  expect(html(message("agent"))).toContain(">Team</span>");
  expect(html(message("customer"))).not.toContain(">Team");
  expect(html(message("agent", true))).toContain(">Team note</span>");
  expect(html(message("agent", true))).not.toContain(">Team</span>");
});
