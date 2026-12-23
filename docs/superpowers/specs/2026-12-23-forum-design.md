# Public forum and private tickets

Date: 23 December 2026. Status: approved.

## Intent

A support area that works like a forum, not a messaging app. A customer chooses whether
each ticket is public or private. Public tickets can be read by anyone, so one answer helps
everyone with the same problem. Private tickets stay between the customer and the team.

Reference: https://getvoxel.io/tickets/

This replaces two limits in `2026-12-21-taskonomy-support-design.md`: "Community forum" and
"Seeing other people's tickets" were both left out of version 1. Private tickets keep the
old rule.

## Confirmed by you

- Public and private tickets both exist, and the customer chooses.
- Signed-in customers can reply on each other's public tickets.
- Private tickets never appear in the public list, not even their titles.
- A new ticket is private unless the customer chooses public.
- The forum is built and tested before live chat.
- The forum follows Voxel's style, with likes and nested replies in version 1.

## Goals

- Anyone can browse and search public tickets without signing in.
- The team answers public and private tickets from the same inbox.
- It reads as a question with answers below it, not as a chat.

**Failure would be:** a private ticket, a team note or a customer's email address showing
in public.

## Not in this version

Following someone else's ticket, choosing one "best answer", editing a post, a report button,
user profiles and @names, a share button, files on other customers' replies, and forum results
in the main site search.

## Approaches

| Option | Trade-off | Result |
|---|---|---|
| Add public or private to the tickets we have | One inbox, one set of statuses, emails and reports. Every public read must be strictly limited. | **Recommended** |
| Separate forum with its own tables | Private tickets cannot leak through it, but the team works in two places and much is built twice | Not proposed |
| Ready-made forum software | Many features, but a second system, a second sign-in and a different look | Not proposed |

## Screens

**From Voxel we take** the layout and behaviour: a list of rounded cards, one filter button that
opens the search and filters, a large question above separate answer cards, a heart and a reply
button on each answer, and replies that open underneath it. **We keep** Taskonomy's colours,
font, and light and dark themes. Voxel lists private tickets with their titles; we do not.

**Forum (`/forum`)**: open to everyone, linked in the header and on the home page.

```text
Forum                                               [New ticket]
Questions from Taskonomy customers, answered by the team and each other.

[                      Filter results                         ]
   opens: search, topic, status, sort (latest activity, newest)

+---------------------------------------------------------------+
| (MR)                                                   Solved |
| How do I export my timesheet?                                 |
| Nusrat N. answered 2 days ago · Mavi R. replied 6 hours ago   |
+---------------------------------------------------------------+
+---------------------------------------------------------------+
| (RH)                                                     Open |
| Invoice totals look wrong                                     |
| No replies yet                                                |
+---------------------------------------------------------------+
                          [Load more]
```

"Answered" names the latest team reply, "replied" the latest customer reply.

**A public ticket (`/forum/6`)**

```text
< Forum
(MR) Posted by Mavi R.
How do I export my timesheet?                            Solved
Posted 21 Dec · Time and attendance

I need last month's hours as a file for my accountant…

Latest v                                        [Write a reply]
+---------------------------------------------------------------+
| (NN) Nusrat N.  [Taskonomy team] · 2d                     ... |
| Open Reports, then choose Export…                             |
| [heart] [reply]                        3 likes · 2 replies    |
+---------------------------------------------------------------+
     (MR) Mavi R. · 1d                                      ...
     Can I choose the dates?
     [heart] [reply]                                   1 like

     (NN) Nusrat N.  [Taskonomy team] · 6h                  ...
     Replying to Mavi R.
     Yes, pick them above the table.
     [heart] [reply]

+---------------------------------------------------------------+
| (RH) Rafi H. · 1h                                         ... |
| This worked for me too.                                       |
| [heart] [reply]                                               |
+---------------------------------------------------------------+
```

- Answers are sorted **Latest** first, or **Earliest**, as on Voxel. The replies under an answer
  are always oldest first, so they read in order.
- "2 replies" opens and closes the replies under an answer. They start closed, as on Voxel. They
  start open when the page was opened from an email or a link to one of them.
- Team replies are clearly marked at both levels.
- The "..." menu holds Copy link and, where allowed, Remove.
- A visitor sees "Sign in to reply" and returns to the same page after signing in. Pressing the
  heart while signed out also leads to sign-in.
- The customer who asked also sees **Mark as solved** and **Make private**.
- Every public reply box says "Everyone can see your reply".
- Enter starts a new line, so nobody posts in public by accident.

**New ticket (`/tickets/new`)** gets one more question, before the send button:

```text
Who can see this?
(•) Private   Only you and the Taskonomy team.
( ) Public    Anyone on the internet, including search engines. Posted as "Mavi R."
              Do not include passwords, payment details or private information.
```

**My tickets (`/tickets`)** still lists all of the customer's own tickets, each marked Public
or Private. A private ticket uses the same layout, with nested replies but without likes, and
so does the private link sent to people who used the contact form.

**Team inbox** keeps its three panes. A public ticket has a clear **Public** mark, a Public or
Private filter, and a reply tab named **Public reply**. Replies from other customers are
marked "Community". Messages stay in time order, and a nested one says "Replying to Mavi R.".
Each message except a team note has a **Reply** button; using it shows "Replying to Mavi R." above
the reply box, with a way to cancel. Like counts are shown.

## Rules

**Public or private**

- The choice is made when the ticket is created.
- A public ticket can be made private at any time, by the customer who asked or by the team.
  The page asks first, because it cannot be undone.
- A private ticket can never become public. Its earlier replies were written in private, and
  the customer can open a new public ticket instead.
- All existing tickets, contact form requests and future chat tickets are private.
- Once private, the ticket disappears from the forum at once. The customer who asked and the
  team still see the replies; the other customers who replied do not.
- The address of a private ticket and of one that never existed give the same "not found"
  page.

**Who can do what on a public ticket**

| | Visitor | Other customer | Who asked | Team |
|---|---|---|---|---|
| Read and search | Yes | Yes | Yes | Yes |
| Open files | No | Yes | Yes | Yes |
| Reply, also to one reply | No | Yes, text only | Yes, with files | Yes, from the inbox |
| Like and unlike | No | Yes | Yes | Yes |
| Remove a reply | No | Their own | Their own | Any customer's |
| Mark as solved, rate the help | No | No | Yes | Sets the status |
| Make private | No | No | Yes | Yes |

- A team member reading the forum gets a link to the ticket in the inbox instead of a reply
  box, so a team answer is never posted as a customer's. The link shows only if they may
  open that ticket in the inbox.
- Agents limited to their assigned tickets can read any public ticket on the forum, like
  anyone else, but manage only their own.

**Likes**

- Any signed-in person can like any answer or nested reply on a public ticket, except their own.
  Pressing again removes the like. Each person counts once.
- The question itself has no like, as on Voxel.
- Everyone sees the number of likes. Nobody is shown who liked something.
- A like sends no email and changes neither the status, the team queue nor latest activity.
- Closed tickets can still be liked. Private tickets and removed replies cannot. When a ticket is
  made private, its likes are no longer shown.
- Likes from a blocked person are not counted while they are blocked.

**Nested replies**

- Anyone who may reply on the ticket may also reply to one answer or to a reply under it.
- There are two levels on screen, so it stays readable on a phone. A reply to a nested reply
  stays in the same group and says "Replying to Mavi R.".
- A nested reply follows the same rules as any other: the same limits, files, status changes
  and removal.
- Nobody can reply to a team note or to a removed reply.
- When an answer is removed, the replies under it stay. "Reply removed" holds its place, and
  replies to it say "Replying to a removed reply". The same goes for an answer by a blocked
  person when others replied under it.

**Statuses**

| Stored status | The public sees |
|---|---|
| Open | Open |
| Waiting for customer | Answered |
| Solved, or closed after being solved | Solved |
| Closed without being solved | Closed |

- Replies from the person who asked and from the team move the status as they do now.
- A reply from another customer changes neither the status nor the ticket's place in the
  team queue. It does count as latest activity on the forum.
- Mark as solved takes the place of Close ticket on a public ticket. It closes after 7 days,
  as now. A closed ticket can still be read, but nobody can reply.

**Names**

- The public sees a first name and last initial, such as "Mavi R.", for customers and team.
- An email address is never shown. Without a usable name it says "Taskonomy user" or
  "Taskonomy team".

**Email**

- The person who asked is told about every reply, from the team or another customer.
- On a public ticket, a customer is also told when someone replies to their own reply. Nobody
  gets two emails for one reply, or an email about their own.
- The assigned agent, or everyone who can see unassigned tickets, is told about every
  customer reply. This is also how the team notices spam.
- Emails still never quote messages.

**Spam and abuse**

- Public tickets and replies appear at once, without approval.
- Posting and liking need a confirmed account. Public tickets, replies and likes each have
  their own limit per person.
- A removed reply says "Reply removed" in its place, and its files no longer open for
  customers. The team can still read it, and the activity history records who removed it.
- The question itself cannot be removed. The ticket is made private instead.
- Blocking a customer also takes their public tickets and replies off the forum. Unblocking
  brings them back.
- Search engines are asked not to list a public ticket until the team has replied.
- Posts are plain text. Links are not clickable.

## What the code does today that matters

- **A customer's email can be saved as their author name** when they have no name
  (`src/db/tickets.ts`). The public pages must never print the saved name as it is.
- **Messages do not record which account wrote them**, only "customer" or "agent" and a name.
  The forum needs the account, to let people remove their own replies and to hide a blocked
  person's.
- **Every customer reply reopens the ticket** (`statusAfterReply`). Replies from other
  customers need their own path.
- **The queue sorts by the time a ticket last changed**, so forum activity needs its own time.
- **The inbox search also searches team notes and email addresses.** The forum needs its own
  search and must not reuse it.
- **File downloads allow only the owner, the team or a private link**, and an agent limited to
  assigned tickets is refused the rest. Public tickets need one more rule.

## Data model

One migration. The existing tables already have row level security; the new one gets it too.

- `tickets.visibility`: `private` or `public`, required, `private` by default. A database
  check allows `public` only when the ticket belongs to an account.
- `ticket_messages.author_id`: the account that wrote it. Empty on older messages.
- `ticket_messages.author_kind`: also allows `member`, another customer. Reports count only
  `agent` for first reply time, so they stay correct.
- `ticket_messages.removed_at`: set when a reply is removed.
- `ticket_messages.parent_id`: the reply this one answers, empty for a direct answer. It keeps
  the exact reply, and the page groups them into two levels. The database allows only a
  message of the same ticket.
- `message_likes`: message, account and time, with one row per person and message.
- An index for the public list.

## Constraints

- Public reads live in their own module and name each column they return. They never return
  the email address, account ID, assignee, priority, tags, rating, team notes or the text of
  removed replies.
- Public reads return only the number of likes and whether the reader liked it, never who did.
- Every action checks on the server who is asking and that the ticket is still public.
- Forum pages read the database on each visit. No cached copy may outlive "Make private".
- Pages can be read and searched, and nested replies opened, without JavaScript.
- The heart is a real button that says "Like" or "Unlike" with the count, and works by keyboard.
- Team-answered public tickets are in the sitemap. `/tickets` stays out of search engines.
- `/tickets/6` opens the forum page when that ticket is public, so links in emails keep
  working.
- WCAG 2.1 AA and `docs/design-system.md`. No new UI library.
- Next 16's guides in `node_modules/next/dist/docs/` are read first, as `AGENTS.md` requires.

## Testing

- **Privacy:** a private ticket is missing from the list, search, sitemap, direct address and
  file downloads, for a visitor and for another customer. Notes, emails and removed text
  never appear in a public result, including when the name is empty or is an email address.
- **Choice:** private by default; private cannot become public; public to private takes effect
  at once; contact form requests cannot be public.
- **Replies:** another customer's reply leaves the status and queue place alone; nobody can
  reply on a private or closed ticket that is not theirs; people remove only their own.
- **Nested replies:** the parent must be in the same ticket, and cannot be a team note or a
  removed reply; a reply to a nested reply lands in the right group; replies survive when their
  parent is removed or its author is blocked, without showing the removed text or name.
- **Likes:** one per person, unlike, not one's own, not on private tickets or removed replies,
  not while signed out; two quick presses never count twice; no result names who liked.
- **Emails:** the author of a reply is told once about an answer to it, and never after the ticket
  became private, or while they are blocked.
- **Moderation:** team removal, activity history, blocking and unblocking.
- **Existing tests** keep passing.
- **In the browser:** visitor, customer who asked, another customer and agent, on a phone and
  a computer, light and dark.

## Build order

1. Migration, public reads, and the privacy tests.
2. Public or private on the new ticket form and in My tickets.
3. Forum list, search and public ticket page, with answers and nested replies.
4. Replies from other customers, also to one reply, with emails and limits. Mark as solved and
   Make private.
5. Likes.
6. Team inbox marks, filter, Public reply, replying to one message and removing replies. Blocking.
7. New layout for private tickets and contact form links.
8. Header, home page, sitemap, then the full check in the browser.

The forum should not go live before step 6: the team needs its tools for removing spam.

## Live chat afterwards

- The `live-chat` branch and the forum change some of the same files, so the merge will need
  care even though it is clean today.
- **Both add migration number 0010.** The chat migration must be made again after the forum's.
  With its current, older date, a database that already has the forum would skip it without
  an error.
- The local main and test databases already have the chat tables from that branch. They must be
  removed before the new chat migration runs there. This does not affect the forum.
- A chat that becomes a ticket is private.

## Calls I made (please check)

1. A private ticket can never become public, and making one private cannot be undone.
2. Public names are shortened to "Mavi R.".
3. Files on public tickets open only for signed-in people.
4. Public posts appear at once, and the team removes bad ones afterwards.
5. Search engines may list public tickets once the team has replied.
6. The name is "Forum", at `/forum`.
7. Voxel's layout and behaviour, in Taskonomy's own colours and font.
8. Nested replies show two levels. Deeper replies stay in the group with "Replying to …".
9. Only the number of likes is shown. Voxel also shows a picture of someone who liked.
10. A customer gets an email when someone replies to their reply.

## Left to the builder

Exact limits, page size, file and component layout, icons, and the wording of empty states and
confirmations.

## Added later: limits set by admins

Asked for and approved on 23 December 2026. At `/team/limits`, admins switch five limits on or
off and choose their numbers, from 1 to 1,000: public tickets a day, new tickets an hour,
replies on one's own tickets an hour, replies on other people's tickets an hour, and likes an
hour. They start at 5, 10, 30, 20 and 100. Each change is recorded and listed on the page.
Sign-in, emails, the contact form, uploads and search keep fixed limits, because switching
those off would open the site to password guessing and spam.
