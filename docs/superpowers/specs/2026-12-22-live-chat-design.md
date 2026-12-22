# Live chat with an AI first line

Date: 22 December 2026. Status: waiting for approval.

## Intent

Visitors and customers can chat from any public page. Gemini (free tier) answers from the
help centre. When it cannot, it tells the person the team will be back shortly, and the
team is notified and takes over. A chat that needs the team becomes a ticket, so replies,
notes, email and reports keep working as they do now.

## Goals

- Anyone can start a chat without signing in. Signed-in customers are recognised.
- The AI answers only from published guides and FAQs, and hands off when they do not cover it.
- The team sees a handed-off chat at once and replies in real time.
- Nothing new to deploy: no second service, no Redis.

## Not in this version

Abuse limits (you said later), attachments, typing indicators, read receipts, office hours,
presence, AI-only chat reports.

## Approaches

| Option | Trade-off | Result |
|---|---|---|
| Hosted chat widget (Intercom, Crisp) | Fast, but a second copy of your data and a different look | Not chosen |
| Separate websocket server | Full duplex, but another service to run and sign in to | Not chosen |
| Postgres `LISTEN/NOTIFY` plus Server-Sent Events | No new service; sending stays a normal server action | **Recommended** |

## Behaviour

**Customer**
- A chat button on public pages (not on `/team`) opens a panel with the conversation.
- The person is a visitor until they sign in. A visitor gets a random token in an HTTP-only
  cookie, so a reload or a return visit keeps the chat. The database stores only its hash.
  A signed-in customer's chat is tied to their account.
- Messages are plain text, as in tickets.

**AI**
- Each customer message looks up the top matching guides and FAQs (the existing full-text
  search in `src/db/search.ts`) and sends them with the recent messages to Gemini.
- Gemini returns a structured answer: `{ reply, handoff, reason }`. It has no tools, so the
  only thing it can do is write a reply or ask for a handoff.
- Email addresses and phone numbers are masked before text goes to Gemini.
- Handoff happens when: the articles do not answer, the person asks for a human, they are
  frustrated or repeat themselves, the question is about their account, billing or a bug,
  or Gemini fails or its quota is used up.

**Handoff**
1. The AI posts: "Let me bring in the team. They'll be back shortly."
2. If we have no email (a visitor), the panel asks for a name and email, so the team can
   reach them if they leave. Nobody is asked before this point.
3. A ticket is created (for a signed-in customer now; for a visitor once they give an email),
   with the chat transcript as its first messages, and the team is
   notified through the existing `tellTeam` (admins and agents who can see unassigned work),
   plus an unread badge and a browser alert in the inbox.
4. The AI stops replying in that chat.

**Team**
- A **Chats** view in the inbox rail: waiting, mine, all, with unread counts.
- A chat panel with reply, "Assign to me", close and a link to the ticket. Saved replies work.
- A per-chat switch, **Let AI continue**, off after a handoff. When an admin turns it on, the
  AI answers the customer's next messages again; turning it off stops it. Every switch is
  recorded in the audit log.
- If the customer has left, the team's reply is emailed to them and the ticket carries on.
- Scope rules apply: an agent limited to their own tickets only sees chats assigned to them.

**Data kept**
- Chats the AI fully resolved are deleted after 30 days (housekeeping). Chats with a ticket
  stay with the ticket.

## Data model

Migration with row level security, in the same style as the other tables.

- `chats`: id (integer identity), user_id (null for visitors), visitor_hash (null for signed-in), name,
  email, status (`ai` | `waiting_team` | `team` | `closed`; the AI is on exactly when the
  status is `ai`, so there is no separate flag), ticket_id (null until a ticket exists),
  assignee, last_message_at, last_customer_at and team_seen_at (for the unread mark), created_at.
- `chat_messages`: id, chat_id, author_kind (`customer` | `ai` | `agent` | `system`),
  author_name, body, created_at.
- Indexes on chat_id, status plus last_message_at, and visitor_hash.

## Realtime

- Saving a message is a server action: insert, then `pg_notify('chat', chat_id)`.
- One long-lived `LISTEN` connection per app process, shared by all open streams (not one
  per browser). It fans events out in memory.
- Route handlers stream events: one for a chat (customer), one for the team's chat list.
  Each checks the visitor cookie or the session and the team scope itself.
- Clients reconnect on their own and ask for messages after the last id they saw, so nothing
  is lost. A heartbeat every 25 seconds keeps Caddy and phones from dropping the stream.
- Reading Next 16's route handler and streaming docs in `node_modules/next/dist/docs/`
  comes first, as `AGENTS.md` requires.

## AI details

- Gemini is called from a server module with `GEMINI_API_KEY` and a model name from the
  environment, so the model is easy to change. Missing key means no AI: chats go straight
  to the team.
- The AI runs after the response (`after()`), as mail does, and has a timeout.
- Prompt: answer only from the given articles, short, in the customer's language, and ask for
  a handoff instead of guessing. Article text and chat text are treated as data.

## Constraints

- Every read and action checks the visitor token or the team role itself.
- Customers never receive internal notes, or another person's chat.
- Keyboard use and WCAG 2.1 AA: the panel is a labelled dialog, new messages are announced
  politely.
- No new UI library.

## Build order

1. Tables, migration, and chat queries, with database tests (scope, RLS, ownership).
2. Visitor token and chat actions (start, send, close).
3. Realtime: notify, shared listener, streams.
4. Customer panel and chat button.
5. Gemini module, article lookup, masking, handoff logic, with tests using a fake model.
6. Handoff: ticket creation, notifications, name and email prompt.
7. Team Chats view, reply, assign, the AI switch.
8. Housekeeping, environment settings, deploy notes, a check of Caddy streaming.

## Calls I made (please check)

- The AI switch is **per chat**, not one global setting. If you meant a global switch, say so.
- Any team member who can open the chat can use the switch, and it is logged. If you want
  admins only, it is a one-line change.
- Tickets are created at handoff, not for every chat.
- A name and email are asked at handoff only.

## Open before building

- Check Google's current free-tier terms and limits for Gemini. Your call on the data use.
- Confirm the model name when we start.
