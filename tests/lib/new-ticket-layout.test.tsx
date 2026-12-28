import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

vi.mock("../../src/app/tickets/actions", () => ({ suggest: async () => [] }));

const { Audience, NewTicketLayout } = await import("@/app/tickets/new/audience");

const render = (start: "private" | "public") =>
  renderToStaticMarkup(
    <NewTicketLayout start={start}>
      <form>
        <Audience postedAs="Ann" />
      </form>
    </NewTicketLayout>,
  );

it("titles the page by who will read the question, in the shared two-column layout", () => {
  const privateTicket = render("private");
  expect(privateTicket).toContain(">New ticket</h1>");
  expect(privateTicket).toContain("Only you and our team can see this");
  expect(privateTicket).toContain("Private by default");
  const publicTicket = render("public");
  expect(publicTicket).toContain(">Ask the community</h1>");
  expect(publicTicket).toContain("Everyone can see this");
});
