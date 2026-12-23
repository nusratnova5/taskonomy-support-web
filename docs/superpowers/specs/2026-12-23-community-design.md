# Community: name, filters and home page

Date: 23 December 2026. Status: approved. Changes the look and name of `2026-12-23-forum-design.md`;
its rules on privacy, replies and moderation stay as they are.

## Intent

The public questions should feel clean, minimal and up to date. The menu name "Forum" and the
"Filter results" button, which hid every filter behind a form, felt old.

## Approaches

| Choice | Considered | Picked |
|---|---|---|
| Name | Community, Discussions, Questions (too close to FAQ), Ask (sounds like a form) | Community |
| Place | Only a page; only the home page (pushes the guides down); both | Own page, with the 3 latest on the home page |
| Filters | Row of pills like Voxel; status tabs; one bar with everything (tight on a phone) | Status tabs |

## Design

- **Address:** `/community` and `/community/6`. `/forum` addresses redirect, with their filters.
  Everything a person reads says "community". Code names (`ForumCard`, `src/lib/forum`) stay.
- **Filters:** a soft search field, then All, Open, Answered and Solved as tabs, with topic and sort
  on the right. Results follow each choice, and typing after a short pause. No submit button.
- **Clear** shows only while a search, topic or status is set.
- **Closed** questions without a solution are under All, without a tab.
- **Rows:** hairlines instead of boxes. Title, one line about the latest activity, quiet status.
- **Phone:** tabs on one line, topic and sort below.
- **Home page:** the 3 latest questions and "See all" under the guides. Left out when there are
  none, or when they cannot be read, so the home page never fails because of them.
- Without JavaScript the tabs and lists are links, and Enter searches.

## Plan

1. Address, redirects and wording. Tests: `forum`, `sitemap`, `ticket-actions`, `notices`, `forum-actions`.
2. `ForumFilters` (client), `ForumCard` as a row, `activityLine` (tested).
3. `listForum(db, query, size)` (tested) and the home page section.
4. All checks, then the browser: computer and phone, light and dark, fast typing, back button.

## Easy to get wrong

- Typing on while results load must not lose letters.
- Two quick choices must both count, and a choice must keep text that was just typed.
- Back, forward and Clear must update the search field.
