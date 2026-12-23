# Taskonomy Support Site: Plan

Date: 21 December 2026. Status: waiting for approval.

This plan treats Taskonomy as having no support site yet.

## 1. Purpose

Give Taskonomy customers one place, `support.taskonomy.app`, to:

1. Solve problems themselves with guides and FAQs.
2. Ask the team for help when they cannot, and follow the answer.
3. See what is new and whether Taskonomy is working.

## 2. Goals and limits

**Success looks like**

- A customer finds a guide within two searches or clicks.
- No request is lost: every ticket has a status and an owner.
- The team can publish and edit content without a developer.
- We can measure first reply time, solve time, searches with no result and article ratings.

**Not in version 1**

- Live chat or phone support.
- AI answers (the assistant on taskonomy.app can be connected later).
- Community forum. Added later: see `2026-12-23-forum-design.md`.
- Languages other than English.
- Seeing other people's tickets, including for workspace owners.

**Failure would be:** a customer seeing another customer's ticket, or a locked-out customer having no way to reach us.

## 3. Who uses it

| User | Can do |
|---|---|
| Visitor | Read guides, FAQ, changelog and status. Send a contact request. |
| Customer (signed in) | All of the above, plus open, reply to, close and rate their own tickets. |
| Support agent | Answer tickets, add internal notes, set status and priority, edit content. |
| Support admin | All of the above, plus manage agents, topics and settings. |

## 4. Features

### 4.1 Help centre (public)

- Home page with a large search box, topic cards and popular guides.
- Topics taken from your current guides: Getting started, Account and security, Workspace, Projects and tasks, Time and attendance, People, CRM and meetings, Messages and docs, Finance, Reports and notices, Settings and plans, Apps and notifications.
- One page per guide with its own address, table of contents, last-updated date, related guides and "Was this helpful?".
- Search across guides and FAQs.
- FAQ page grouped by topic.
- Starting content: guides imported once from `braingigllc-crm-v2/docs/customer-support-knowledge.md`, and the FAQ and changelog from the app. After that, the support site is where they are edited.
- Anyone can rate a guide, signed in or not.

### 4.2 Tickets (signed in)

- New ticket: topic, subject, description, priority (Low, Normal, Urgent), up to 5 files of 10 MB each (images, PDF).
- Matching guides are suggested while the customer types the subject.
- Statuses: **Open** (waiting for us), **Waiting for you**, **Solved**, **Closed**.
  - An agent reply sets Waiting for you. A customer reply sets Open.
  - Solved tickets close after 7 days without a reply. A reply before then reopens them.
- Email to the customer on receipt, reply and solve. Email to the team on new ticket and reply: the assigned agent, or all agents if none.
- Customer rates the answer after it is solved.

### 4.3 Contact form for people who cannot sign in

A public form (name, email, message) that creates a ticket. The sender gets a private, expiring email link to read and answer it. This covers sign-in problems. It is protected against spam and takes no file uploads.

### 4.4 Team area (`/admin`)

- Ticket queue with filters: status, topic, priority, plan, agent.
- Assign tickets, add internal notes the customer never sees, use saved replies.
- Each ticket shows the customer's workspace, plan and role.
- Editors for guides, FAQs, topics and changelog, with draft and publish.
- Simple reports for the measures in section 2.

### 4.5 Updates

- Changelog page.
- Status page: each part (web app, sign-in, meetings, email) shown as Working, Degraded or Down, set by the team, with incident history. Automatic monitoring can come later.

## 5. Pages

```
/                        search, topics, popular guides
/docs/[topic]            guides in a topic
/docs/[topic]/[guide]    one guide
/search                  results
/faq
/changelog
/status
/contact                 form for people who cannot sign in
/login
/tickets                 my tickets
/tickets/new
/tickets/[id]
/admin                   queue
/admin/tickets/[id]
/admin/content
/admin/reports
/admin/settings
```

## 6. Approaches considered

| Option | Trade-off | Result |
|---|---|---|
| Custom site: Next.js and PostgreSQL | Most work, full control, knows the customer's account | **Chosen by you** |
| WordPress with a helpdesk plugin | Quicker, but separate login and second system | Not chosen |
| Ready-made helpdesk service | Fastest, but monthly fee and data held elsewhere | Not chosen |

## 7. Technical design

Items below are my proposals unless marked as your choice.

| Part | Proposal |
|---|---|
| Framework | **Next.js** (your choice), App Router, TypeScript |
| Database | **PostgreSQL** (your choice), a separate database for support, using Drizzle ORM |
| Design | Tailwind, Figtree font and Taskonomy colours, light and dark, mobile first |
| Sign-in | Existing Taskonomy accounts through your app's Supabase Auth: password or email code |
| Search | PostgreSQL full-text search |
| Email | SMTP |
| Files | Private S3-compatible storage, opened through short-lived links |
| Hosting | Docker, with daily database backups |

**Sign-in and account details**

- No Google sign-in: it would create a new Taskonomy account for someone who has none. Customers who use Google in the app sign in here with an email code.
- The support site stores no passwords. It keeps the Taskonomy user ID, name and email.
- When a ticket is created, the site reads workspace name, plan and role using the customer's own login, so your app's access rules still apply. It saves a copy on the ticket.
- Agents sign in the same way. Only people listed in the support database get the team area. The first admin is added with a setup command.
- Passkey sign-in is left for later.
- A customer already signed in to the app will need to sign in once on the support site.

**Main data:** users, agents, topics, articles, FAQs, tickets, messages, internal notes, attachments, saved replies, ratings, changelog entries, status components, incidents, search log, audit log.

## 8. Minimum SaaS standards

- **Privacy:** every ticket, message and file request is checked on the server for ownership. Ticket pages are hidden from search engines.
- **Security:** HTTPS, rate limits on forms and sign-in, spam protection, file type and size checks, cleaned HTML, audit log of team actions.
- **Reliability:** daily backups with a tested restore, error monitoring, health check.
- **Accessibility:** WCAG 2.1 AA.
- **Speed and SEO:** pre-rendered public pages, page titles and descriptions, sitemap.
- **Legal:** links to Privacy, Terms and Refunds.
- **Testing:** automated tests for ticket access rules, status changes and emails.

## 9. Build order

| Phase | What you get | Done when |
|---|---|---|
| 1. Foundation | Project, database, design, sign-in | A Taskonomy customer can sign in |
| 2. Help centre | Guides, search, FAQ, content editor, guide import | Your existing guides are live and editable |
| 3. Tickets | Tickets, files, emails, contact form, team queue | A request goes from customer to agent and back |
| 4. Updates | Changelog, status page | The team can publish both |
| 5. Launch | Ratings, reports, security check, backups, deploy | Everything in section 8 is checked |

Launch happens after phase 5. Each phase gets its own detailed task list before it is built.

## 10. What I need from you

- Approval of this plan, or changes.
- Before phase 1: the address and publishable key of a test copy of the app's Supabase project, entered by you into a local settings file, and the support site's address added to its allowed sign-in redirects.
- Before phase 3: who the support agents are, and which email address sends ticket mail.
- Before launch: where to host it, and the DNS record for `support.taskonomy.app`.

## 11. Left to the builder

Table layouts, component structure, exact screen designs and library choices not named above.
