# Taskonomy Support: redesign, search first

Date: 21 December 2026. Status: approved.

## 1. Intent

The support site works but looks plain. Make it modern, minimal and clean, with the best experience for someone who has a problem and wants an answer. It should be recognisably Taskonomy without copying the main site or the app.

**Success looks like**

- A visitor finds a likely answer from the home page by typing a few letters or with one click.
- Every page feels like one product, in light and dark, on a phone and a desktop.
- When no guide helps, the way to reach the team is obvious.

**Not wanted**

- A copy of taskonomy.app (sale banners, popups, marketing sections).
- Decoration that slows reading: background effects, scroll-triggered fade-ins, looping motion.
- Changes to tickets, sign-in, email or access rules. Only their appearance changes.

## 2. Approaches

| Option | Trade-off | Result |
|---|---|---|
| A. Search first | Fastest to an answer. Polish comes from type, spacing and motion. | **Chosen by you** |
| B. Product modules grid | More eye-catching, slower to scan, needs artwork | Not chosen |
| C. Docs workspace | Great for reading, weak home page | Used only for guide pages (my proposal) |

Everything below is my proposal unless marked otherwise.

## 3. Look

**Idea:** a quiet page where the search box is the one bold thing.

**Colour.** Brand green stays, used only for actions, focus and the current item.

| Token | Light | Dark |
|---|---|---|
| Page | `oklch(0.985 0.003 150)` | `oklch(0.16 0.008 155)` |
| Surface (search, menus, cards) | `#ffffff` | `oklch(0.205 0.01 155)` |
| Text | `oklch(0.21 0.015 155)` | `oklch(0.95 0.006 150)` |
| Secondary text | `oklch(0.45 0.015 155)` | `oklch(0.72 0.012 150)` |
| Hairline | text at 10% | white at 9% |
| Brand | `oklch(0.42 0.11 155)` | `oklch(0.72 0.13 155)` |
| Text on brand | white | `oklch(0.16 0.02 155)` |
| Brand tint (hover, current item) | brand at 8% | brand at 14% |

**Type.** Figtree, as now. Home heading 44px on desktop and 30px on phones, page title 30px, section title 17px, body 16px with 1.7 line height in guides. Text lines stay under about 70 characters.

**Shape.** Three radii: 8px for small controls, 12px for buttons and fields, 16px for panels. One soft shadow, only on things that float (search results, menus). Lists use hairlines, not a box around every item.

**Icons.** `lucide-react`, one icon per topic, chosen by topic address with a default for topics the team adds later.

## 4. Pages

### Header and footer (every page)

- Header: Taskonomy mark and wordmark, "Support", links to FAQ, What's new and Status (with a small status dot), theme switch (system, light, dark), sign in or account menu, and an "Open Taskonomy" button that goes to dash.taskonomy.app.
- A search button in the header on every page except home. It opens the same search in a centred panel. `⌘K` or `Ctrl+K` opens it from anywhere.
- On phones the links move into a menu.
- Footer: three short columns (Help, Taskonomy, Legal) and the Brain Gig line.

### Home

```
              How can we help?
   [ search guides and answers        ⌘K ]
      popular: Timers · Roles · Invoices

  (icon) Getting started    (icon) Time and attendance   (icon) Finance
  Sign in                   Timers                       Invoices
  Join an agency            Check in                     Payroll
  Roles                     All 3 guides

  [ Still stuck?  Open a ticket   ·   Cannot sign in? Contact us ]
```

- Topics have no boxes. Each lists up to 3 guide titles, then "All N guides".
- Popular guides become small links under the search box (the first 3).
- A current incident shows as a slim bar above the heading.

### Search (the one bold thing)

- Results appear under the box as the visitor types, from 2 letters, each marked Guide or FAQ with its topic.
- Arrow keys move, Enter opens, Esc closes. Enter with nothing highlighted goes to `/search`.
- States: searching, results, nothing found (with "Open a ticket"), too many searches, and failed (with a link to the full search page).
- Without JavaScript the box still submits to `/search`.

### Guide and topic pages

- Three columns on wide screens: topics and their guides (left), article, "On this page" with the current section marked (right).
- Below 1024px the left column becomes a "Browse guides" drawer and "On this page" sits above the article.
- "Was this helpful?" and related guides become clear blocks. A "Not solved? Open a ticket" line follows.

### Other pages

| Page | Change |
|---|---|
| Search results | Same result rows as the live results, with a short line of matching text |
| FAQ | Topic jump links, cleaner expanding rows |
| Status | One large overall state, then components and incident history |
| What's new | Timeline ordered by date |
| Sign in, contact | One centred panel |
| My tickets, new ticket, ticket | New fields, buttons and badges; conversation reads as a thread; useful empty state |
| Team area | Same fields, buttons, badges and tables. No layout redesign |
| Not found, error | A search box and a way home |

## 5. Motion

| Where | What moves | Length |
|---|---|---|
| Search results | Panel opens and grows from the box; highlight slides between rows | 160ms |
| Page changes | Short crossfade, with React `ViewTransition` | 180ms |
| Home, first load | Heading, box and topics settle in once | 400ms in total |
| Buttons, links, rows | Colour and small arrow nudge on hover and press | 120ms |
| FAQ rows, menus, drawer | Open and close smoothly | 200ms |

No animation library. All of it stops when the device asks for reduced motion, and nothing is hidden waiting for an animation.

## 6. How it gets built

- Next.js and Tailwind as now. One new dependency: `lucide-react`.
- Shared pieces first (button, field, badge, list row, panel, page header) so pages stay consistent.
- New endpoint `GET /api/search?q=` returning the same results as the search page, limited to published content, 120 requests a minute per visitor.
- Search log: live typing is not recorded. A search is recorded once when a result is opened, when the full search page is used, or when the visitor gives up on a query with no results. This keeps the reports meaningful.
- The line of matching text on the search results page comes from the database search itself.
- "Gives up" means closing the results or leaving the box while nothing was found.
- Home needs one new read: each topic with its first 3 guide titles.

## 7. Constraints

- WCAG 2.1 AA, including keyboard use of search and visible focus.
- Public pages keep reading without JavaScript.
- No database changes.
- Existing tests keep passing. New tests cover the new reads, the search endpoint and the logging rule.
- Each page is checked at 375px, 768px and 1280px in both themes.

## 8. Build order

1. Colours, type, shared pieces, header and footer.
2. Search and home.
3. Guides, topics, FAQ, status, what's new.
4. Sign in, contact and tickets.
5. Team area, motion pass, accessibility check.

## 9. Left to the builder

Exact spacing, component file layout, icon choice per topic, wording of empty states.
