# Design system

See it live at `/admin/design` (team members only).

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

`tests/lib/design.test.ts` fails if a component breaks the colour, size or corner rules.
