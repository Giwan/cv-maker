# Multiple templates

> Built: the architecture and three variants of the current design. A visual
> check in the running desktop app is still open. Advanced templates with their
> own renderer come later.

The PDF design is hard-coded in `src/pdf/`: colours in `theme.ts`, geometry in
`layout.ts`. This plan puts both behind a template registry so a client can pick
a variant, and a later template only adds its own renderer.

## Decisions

| Topic        | Decision                                                                                                                            |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Variant      | A set of colours and layout settings fed into the existing renderer.                                                                |
| Variants     | `classic` (default, navy band, grey sidebar left), `classic-right` (sidebar right), `teal` (teal accent, light sidebar, slim band). |
| Default      | `classic`; its rendered output stays identical to the previous PDF.                                                                 |
| Choice       | Template page opened from the sidebar footer, never a wizard step. Hidden before a draft exists.                                    |
| Storage      | `concept.ui.templateId`; embedded in the PDF with the draft. Missing or unknown id falls back to `classic`.                         |
| Resume data  | The id stays out of JSON Resume; the export remains schema-clean.                                                                   |
| Editor       | `/beheer` has no template control in this phase.                                                                                    |
| Architecture | Registry entry `{ id, labelKey, render, theme }`; `TemplateTheme` travels through `Ctx`.                                            |
| Names        | Locale dictionaries (en-GB, nl-NL). No public-site change.                                                                          |

## Non-goals

- Thumbnails, a template gallery or public-site pages.
- Per-template fonts, section order or a second renderer.
- Editor-managed defaults or restricted variant lists.

## Plan

Each step is one red-green-refactor cycle. Run `deno task verify` after every
step; it stays green between steps.

### 1. Characterise the current PDF

- **Red/green:** add a characterisation test that renders a fixed resume and
  stores its shape and content snapshot (`tests/pdf-shapes.ts`,
  `tests/pdf-content.ts`). It passes on the current code.
- **Done when:** the test fails on any change to colours or geometry of the
  current design.

### 2. Template types and constants

- **Red:** a test asserts that `TEMPLATE_IDS` lists exactly the three ids and
  that `DEFAULT_TEMPLATE_ID` is `classic`.
- **Green:** add `src/constants/templates.ts` (`TEMPLATE_ID`, derived
  `TEMPLATE_IDS`, `DEFAULT_TEMPLATE_ID`) and `src/types/template.ts`
  (`TemplateId` derived from the constant, `TemplateTheme`, `Template`).
- `TemplateTheme` holds the palette (band, sidebar, accent, ink, muted, line,
  rule, label) and the layout settings (`sidebarSide`, `bandHeight`).

### 3. Classic theme from current values

- **Red:** a test asserts that the `classic` theme equals today's `theme.ts` and
  `layout.ts` values.
- **Green:** add `src/pdf/templates/classic.ts` built from the existing
  constants. Nothing reads it yet.

### 4. Layout as pure functions of the theme

- **Red:** tests in `tests/layout_test.ts` for `bandRect`, `sidebarRect`,
  `photoBox`, `headerText`, `contentTop` and the column rects, each taking a
  `TemplateTheme`. Cases: classic matches current numbers; `sidebarSide: right`
  mirrors the sidebar, photo and columns; a slim `bandHeight` moves `contentTop`
  and the header text.
- **Green:** turn the layout helpers into functions of the theme; derive
  `LEFT_COLUMN`/`RIGHT_COLUMN` from it. Name the side decision once
  (`isSidebarRight(theme)` in a predicate module).
- **Refactor:** remove the fixed column constants once no caller uses them.

### 5. Theme through `Ctx`

- **Red:** step 1 still passes when `renderPdf` receives the classic theme
  explicitly.
- **Green:** add `theme` to `Ctx`; `header.ts`, `section.ts`, `leftColumn.ts`,
  `rightColumn.ts` and `photo.ts` read colours and geometry from `ctx.theme`
  instead of importing them. `theme.ts` keeps only `A4` and colours shared by
  all templates (`WHITE`).
- **Done when:** no file in `src/pdf/` imports a palette colour directly and
  step 1 stays byte-identical.

### 6. Template registry

- **Red:** tests for `templateFor(id)`: each known id returns its template; an
  unknown or missing id returns `classic`.
- **Green:** add `src/pdf/templates/registry.ts` with the three entries; each
  `render` points to the current column renderer. Add `classic-right.ts` and
  `teal.ts` themes.
- **Red/green:** rendering tests: `classic-right` draws the sidebar on the right
  edge; `teal` draws the band in the teal colour at the slim height.

### 7. `renderPdf` selects the template

- **Red:** `renderPdf({ templateId })` renders the chosen variant; without an id
  it renders classic.
- **Green:** add `templateId` to `RenderPdfOptions`; `renderPdf` resolves it
  through `templateFor` and calls the entry's `render`.

### 8. Template id in the draft

- **Red:** tests in `tests/validate_test.ts`: a known, unknown or missing
  `ui.templateId` validates; a non-string fails. Unknown ids stay valid so a
  draft from a newer app version still opens and renders as `classic`.
- **Green:** add optional `templateId?: TemplateId` to `Concept.ui`. No
  schema-version bump: the field is optional and additive. The fallback rule
  lives once in `templateIdOrDefault` (`src/template-id.ts`).
- **Red/green:** `renderConceptPdf` passes `concept.ui.templateId` to
  `renderPdf`, which covers both the desktop and the browser runtime.

### 9. Round trip through the PDF

- **Red:** in `tests/char-pdf-roundtrip_test.ts`, export a draft with `teal`,
  reopen the PDF and assert the restored concept keeps `teal`.
- **Green:** expected to pass through the existing embedded draft; fix
  `src/pdf/data.ts` or `src/cv-import.ts` only if it does not.

### 10. Change the template in the session

- **Red:** a test in `tests/seam-draft_test.ts` for a pure
  `withTemplate(concept, id)` that returns a new concept with the id set and
  `meta.updatedAt` from the passed clock, without mutating the input.
- **Green:** add it to `src/application/draft-operations.ts`; expose a
  `setTemplate` action through the session controller so the draft is saved and
  the live preview re-renders.

### 11. Variant names

- **Red:** `tests/i18n-parity_test.ts` fails until both UI dictionaries carry a
  label per template id and the template-page strings.
- **Green:** add the labels to `src/locales/ui-en-GB.ts` and `ui-nl-NL.ts`:
  Classic / Klassiek, Classic – sidebar right / Klassiek – zijbalk rechts, Teal
  / Petrol. Derive the keys from `TEMPLATE_IDS`.

### 12. Template page from the sidebar

- **Red:** UI tests in `tests/ui-preact-template-page_test.ts`:
  - the sidebar footer shows a "Template" button; the topbar shows none;
  - the button opens a page with a labelled radio group, one native radio per
    template and the current one checked; the button gets `aria-current`;
  - choosing a radio stores the id on the draft;
  - "Back to the questions" and choosing a step both close the page.
- **Green:** `src/ui-preact/template-page.tsx` composes a screen header,
  `TemplateChoices` (`template-choices.tsx`) and a back action. The page state
  lives in `useTemplatePage`; `wizard-shell.tsx` swaps it in for the step
  content and keeps the preview rail. Native radios give arrow-key movement in
  WKWebView without custom key handling.
- The page is the place to grow richer template previews later.
- Styles in `src/ui/app-styles.css` use existing tokens.
- Run the `react-dry-components` JSX checker on the new and changed files.

### 13. Documentation

- `docs/design.md` §8: describe the three variants and that classic is the
  default; the reference image still defines classic.
- `docs/data-model.md`: document `ui.templateId` and its fallback.
- `docs/roadmap-planning.md`: update the status of item 4.
- Move this file to `docs/roadmap/done/` when steps 1–12 ship.

## Acceptance

- Without a chosen template, export matches the step 1 snapshot exactly.
- Each variant renders and survives export and reimport.
- The template page works with the keyboard only, in both locales.
- Adding a fourth variant needs one theme file, one registry entry and two
  labels.
- `deno task verify` passes.
