# Richer guides

Date: 23 December 2026. Status: written and applied to the local site. The live site waits for a separate yes.

## Why

The 34 guides average about 70 words, with no steps. Support sites of similar products answer with numbered steps, who can do it, and what to do when it fails.

## What changes

- Every guide gets a one-line summary, a **Who can do this** line where access differs, numbered steps where there is a task, and common problems where the app shows them. Guides that only explain something stay short.
- Plain words. No internal terms (RLS, LiveKit, heartbeats, service worker).
- Button names and messages come from the current app, Taskonomy 2, released 24 November 2026. **Not** from `braingigllc-crm-v2`: its last commit is 19 October 2026, before the rebuild, so its menus, roles and steps are out of date.
- What the source does not show is not claimed.
- Addresses (`id`), topics and order stay the same. Some titles changed, such as "Dashboard" to "Home page". The four guides marked for review stay drafts.

## Source

The signed-in app at dash.taskonomy.app, on 23 December 2026: its menus, plus the button text, messages and role rules in its public page code. Nothing was changed in the workspace. The steps were read, not performed.

## Not included

- Screenshots or video. They need a signed-in account with demo data.
- Changes to page design, FAQs, or the Taskonomy app.
- The live site. It is updated only after a separate yes.

## Approaches

| Option | Trade-off | Result |
|---|---|---|
| Edit `content/guides.md`, then update only guides nobody has changed | Reviewable in one file, repeatable on the live site, keeps team edits | **Chosen** |
| Type all 34 into the team editor | No code, but slow, and must be repeated on the live site | Not chosen |
| Overwrite every guide from the file | Simplest, but would erase team edits | Not chosen |

## How the update works

`npm run content:update -- <old guides file>` compares each guide in the database with the old file.

- Title and text still match the old file: the new title and text are saved.
- Anything else (edited, renamed, deleted): left alone and listed.
- Draft or published state, topic and order are never touched.
- Nothing is saved without `--apply`; without it the command only lists what it would do.

## Checks

- Tests: updates unchanged guides, keeps edited ones, does not bring back deleted ones, keeps drafts, and a second run changes nothing.
- A test keeps internal terms out of the guides file.
- Guides are read in the browser on a desktop and a phone.
