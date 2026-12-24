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
| Public header | `src/components/site-header.tsx` | Left: logo with "Support", and nothing beside it, so "Support" does not read as a menu item. On hover both share one grey background (`bg-muted`), and the logo keeps its colours. Middle: Guides (one link; the topics show while the mouse is on it, with no arrow), FAQ, Community. Right: search, theme, My tickets, the account, then Get help. "Get help" is the only button; "Sign in" is a plain link. The team sees neither Get help nor an account menu, only the way back to the team area. Links to the app and to What's new are in the footer. Stays in view. `scroll-padding-top` in `src/app/globals.css` keeps link targets below it; what sticks under it uses `top-22` (88px). |
| Guide text | `.prose-content` in `src/app/globals.css` | Tables have lines between rows only. Pictures fit the text and are at most 32rem tall. Pages of text or results stay within `max-w-3xl`. |
| Containers | `Panel`, `PageHeader`, `RowLink` | |
| Labels | `chip(active)`, `Badge`, `Avatar`, `Menu` | |
| Opening and closing | `fold`, `pop`, `unfold` on what opens; `panel`, `drawer` on a `<dialog>`; all in `src/app/globals.css` | Nothing appears or goes in a single frame. 120 to 200 ms, and none with reduced motion. |
| Waiting | `late` on "Loading…" | Shows only after 300 ms, so quick pages do not flash it. |

`tests/lib/design.test.ts` fails if a component breaks the colour, size, spacing or corner rules, or opens without one of these.
