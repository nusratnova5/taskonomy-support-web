# Unread tickets

Date: 24 December 2026. Status: approved in conversation.

## Intent

An admin or agent notices a new ticket or reply without reloading, and can tell what they
have not read yet. Before this, every row looked the same and email was the only alert.

## Approaches

| Option | Trade-off | Result |
|---|---|---|
| Read state for each person | A ticket stays unread for you after a teammate reads it | **Chosen by you** |
| Read state shared by the team | Simpler, but a ticket can be opened and then forgotten | Not chosen |

New tickets are found by asking the server every 30 seconds. A held-open connection would be
faster, but the site runs on Vercel and half a minute is soon enough.

## Behaviour

- **Unread** means a new ticket, or a new customer or community reply, since you last opened it.
  Team replies, team notes, removed replies and your own messages do not count.
- It stays unread, whatever its status, until you open it. Opening it marks it read.
- A reply that arrives while the ticket is open counts as read once the page is on screen.
- Unread rows have a green dot and bold text. Read rows are normal weight.
- An "Unread" button beside the view name lists unread tickets, with their number.
  The ticket you have open stays in that list until you leave it.
- The number also shows on Inbox in the team menu and in the browser tab: "(2) Team inbox".
- The list updates about every 30 seconds without losing your place or what you are typing.
- The order of the list does not change: priority, then longest waiting.
- An agent limited to their own tickets is only told about those.
- Everything written before the launch, or before someone joined the team, counts as read.

## Not part of this

Sounds, desktop pop-ups, a "mark as unread" button, and any change to the emails.
