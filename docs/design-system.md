# Design system

See it live at `/team/design` (team members only).

| What | Where | Rule |
|---|---|---|
| Colours | tokens in `src/app/globals.css` | Never write a colour value in a component. |
| Text sizes | `text-2xs`, `xs`, `sm`, `base`, `heading`, `xl`, `title`, `display` | No sizes in square brackets. |
| Corners | `rounded-control` (8px), `rounded-field` (12px), `rounded-panel` (16px), `rounded-full` | No other corner sizes. |
| Titles | `pageTitle`, `sectionTitle`, `overline` in `src/components/ui/styles.ts` | |
| Buttons | `buttonClass(variant, full, size)`; `iconButton` for an icon alone | An icon button has `aria-label` and `data-tip`. |
| Fields | `field` (forms), `quietField` (search, inline entry) | |
| Containers | `Panel`, `PageHeader`, `RowLink` | |
| Labels | `chip(active)`, `Badge`, `Avatar`, `Menu` | |
| Opening and closing | `fold`, `pop`, `unfold` on what opens; `panel`, `drawer` on a `<dialog>`; all in `src/app/globals.css` | Nothing appears or goes in a single frame. 120 to 200 ms, and none with reduced motion. |
| Waiting | `late` on "Loading…" | Shows only after 300 ms, so quick pages do not flash it. |

`tests/lib/design.test.ts` fails if a component breaks the colour, size or corner rules, or opens without one of these.
