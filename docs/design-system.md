# Design system

| What | Where | Rule |
|---|---|---|
| Colours | tokens in `src/app/globals.css` | Never write a colour value in a component. |
| Text sizes | `text-2xs`, `xs`, `sm`, `base`, `heading`, `xl`, `title`, `display` | No sizes in square brackets. Section headings inside a guide are 22px (`.prose-content h2`). |
| Spacing | `1` `2` `3` `4` `6` `8` `12` `16`: 4, 8, 12, 16, 24, 32, 48, 64px | No other margin, padding or gap (`0`, `px` and `auto` are fine). 24px under a page title. 48px between page sections (`sectionGap`). 64px above the footer. Header controls 40px, fields 44px, links in mobile menus 44px. |
| Corners | `rounded-control` (8px), `rounded-field` (12px), `rounded-panel` (16px), `rounded-full` | No other corner sizes. |
| Titles | `pageTitle`, `sectionTitle`, `overline` in `src/components/ui/styles.ts` | |
| Buttons | `buttonClass(variant, full, size)`; `iconButton` for an icon alone; `toolButton` for an icon with its name | An icon button has `aria-label` and `data-tip`. On phones a `toolButton` shows its name, not its icon. |
| Fields | `field` (forms), `quietField` (search, inline entry) | A field with a border uses `border-input` (3:1 contrast). `border-border` is only for decoration. |
| Public header | `src/components/site-header.tsx` | Left: logo with "Support", and nothing beside it, so "Support" does not read as a menu item. On hover both share one grey background (`bg-muted`), and the logo keeps its colours. Middle: Docs (one link), FAQ, Community, in muted text that darkens on hover. The search box is a soft grey fill with no border. Right: the search box (an icon below xl), then Contact, then the account: "Sign in" for a visitor, or a round avatar whose menu holds My tickets, Account, Sign out and the Theme switch. Visitors and the team have no such menu, so the theme icon stays in the bar for them, before Contact. "Contact" is the one solid button; "Sign in" is an outlined button of the same size, and the theme icon sits in a matching outlined square. The page you are on is green with a line under it, never a filled pill. An agent also sees My tickets beside the way back to the team area. The team sees neither Contact nor an account menu, only the way back to the team area. Links to the app and to What's new are in the footer. Stays in view. `scroll-padding-top` in `src/app/globals.css` keeps link targets below it; what sticks under it uses `top-22` (88px). |
| Form pages | `SplitPage` in `src/components/split-page.tsx`; `AuthPanel` wraps it | Contact, new ticket, sign in, sign up, forgot and reset password, confirm email, two-step sign-in, account and expired link all use it. The title (`pageTitle`) and one short line are on the left, with up to three one-line facts under them on wide screens only. The form is on the right. Two equal columns, a 1px line between them (80% of the height, centred, 48px of space each side), and the left side centred against the form. On a phone the title comes first, then the form, and the facts are hidden. Keep the text short: a visitor reads a page in a minute or two. |
| Names | "Contact" on the buttons and links that lead to `/contact`, "Contact us" in sentences and as the page title. "New ticket" for the form a signed-in customer fills in (`/tickets/new`) and its button, with a plus icon. | `tests/lib/design.test.ts` fails if "Get help" comes back as a label. |
| Guide text | `.prose-content` in `src/app/globals.css` | Tables have lines between rows only. Pictures fit the text and are at most 32rem tall. Pages of text or results stay within `max-w-3xl`. |
| Containers | `Panel`, `PageHeader`, `RowLink` | |
| Labels | `chip(active)`, `Badge`, `Avatar`, `Menu` | |
| Opening and closing | `fold`, `pop`, `unfold` on what opens; `panel`, `drawer` on a `<dialog>`; all in `src/app/globals.css` | Nothing appears or goes in a single frame. 120 to 200 ms, and none with reduced motion. |
| Waiting | `late` on "Loading…" | Shows only after 300 ms, so quick pages do not flash it. |

`tests/lib/design.test.ts` fails if a component breaks the colour, size, spacing or corner rules, or opens without one of these.
