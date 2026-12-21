# Team inbox (stage 1 of 3)

Date: 22 December 2026. Status: waiting for approval.

## Intent

Make the team area a place where support is pleasant and fast: find the right ticket,
see everything about it, and act on it without leaving the screen.

Stage 2 is notifications (email and in-app). Stage 3 is the customer side and public
pages. Neither is part of this document.

## Approaches

| Option | Trade-off | Result |
|---|---|---|
| Table and ticket page with side panel | Most room for filtering and bulk actions | Not chosen |
| Three-pane inbox | Fast to work through tickets; narrow list, tight on small screens | **Chosen by you** |

## Screen

```text
Views          | Search and filters        | #6 Subject          | Details
Open        12 | ☐ Subject          2h     | conversation        | Status
Mine         3 |   customer · tags         |                     | Priority
Unassigned   4 | ☐ Subject          1d     |                     | Topic
Waiting      2 |   customer · tags         | [Reply] [Team note] | Assignee · Assign to me
Solved         |                           | ________________    | Tags
Closed · All   |                           |             [Send]  | Customer's tickets
Content, Reports, Team …                                         | Activity
```

- 1280px and wider: all four columns. 1024 to 1279px: details open from a button.
  Below 1024px: one column at a time, with a way back.
- The team area uses the full width, with a slim header and no site footer.
- The open ticket, view, search, filters and sort are in the address, so a page can be
  reloaded or shared with a teammate.

## Features

**Finding**
- Views with counts: Open, Mine, Unassigned, Waiting for customer, Solved, Closed, All.
- Search: ticket number, subject, message text, customer name and email.
- Filters: status, priority, topic, assignee, tag. Each shows as a removable chip.
- Sort: urgent then longest waiting (default), latest activity, newest.
- 50 tickets at a time, with "Load more".

**Acting on many**
- Tick tickets, then assign, add or remove a tag, set status or set priority.
- Each change is checked and recorded as a single change is. Solving emails the customer.

**One ticket**
- Separate **Reply** and **Team note** tabs. The note tab looks clearly different, so a
  note is not sent as a reply. Each keeps its own unsent text while you switch.
- Saved replies in both. Files on replies only, as now.
- Details: status, priority, topic (now editable), assignee with "Assign to me", tags,
  the customer's other tickets, rating, and activity history.
- Changes save as soon as they are picked. If someone else changed the ticket first,
  you are told and shown the new values.

**Tags**
- Seen only by the team. Any team member can create one while tagging; up to 30
  characters; the same name in different capitals is one tag.
- Admins rename and delete them on the Team page.

**Keyboard** (my proposal): `j` and `k` move through the list, `r` writes a reply,
`n` writes a note, `/` searches. Off while typing.

## Look

The current colours, type and light and dark themes. Denser than the public pages:
compact rows, clear status and priority marks, calm empty and loading states.

## Constraints

- Every read and action checks team membership itself. Customers never receive tags,
  notes or activity.
- Keyboard use and WCAG 2.1 AA.
- New tables (tags, ticket tags) arrive as a migration with row level security.
- No new UI library (my proposal).

## Not included

Response-time targets and timers, warnings that a teammate is replying, automatic
rules, AI, custom saved views, live updating (stage 2).

## Testing

View counts and contents, search, each filter and sort, bulk actions including a
customer attempting them, tag rules, stale-change protection, and that customer pages
never show tags or notes.

## Left to the builder

Component layout, exact spacing, icons, wording of empty states.
