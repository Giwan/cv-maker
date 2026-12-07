# Design document — CV-maker PoC (wizard style)

_Version 2.2 — 25 November 2026. Design system: **Material Design 3**
(m3.material.io), with the Google Forms look as the starting point: purple as
the primary colour, cards with an outline, filled text fields._

_This document describes the current wizard as-built. The same components are
used in the desktop webview and the browser/PWA. Storage permission and export
semantics are specified in [privacy-and-storage.md](privacy-and-storage.md) and
[pwa-contracts.md](pwa-contracts.md)._

---

## 1. Design principle

One question = one **card**. Per card: question + answer element. Validly
completed cards show a **green check** at the top right (Material Symbol
`check_circle`).

**Interaction model (decided):** hybrid. One **step** per screen, with several
cards per step in a **two-column grid**; within the step, the form scrolls.
Short questions take up half the width; long questions (textarea, period) take
the full width. Photos, rating, date and year take half the width. On narrow
screens it becomes one column. Staff read along, and the customer never sees a
wall of all questions at once. The progress bar counts steps, not cards. **No
cards within cards:** a **group** (for example work experience) is a section
with a heading and, underneath it, a grid of cards; the group itself has no
frame. The cards within the group follow the same card approach.

### Layout: desktop first

This is a **desktop-first application**; the desktop window is 1120 × 900 px by
default and the browser layout uses the same width breakpoints. The available
width is used instead of a narrow centred column.

| Width    | Layout                                                                                                                                                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ≥ 900 px | **Two columns:** on the left a **step rail** of 240 px with all steps one below the other (`position: sticky`), on the right the content. The rail never scrolls horizontally; all steps remain visible. The whole is at most 1120 px wide. |
| < 900 px | **One column:** the same rail becomes a horizontal row above the content; the row scrolls horizontally if the steps do not fit.                                                                                                             |
| < 560 px | Cards become one column; the navigation buttons are placed one below the other.                                                                                                                                                             |

The step rail is a `nav` with `aria-label="Stappen"`; each step is an ordinary
button with a number and the title. The active step has `aria-current="step"`
and the filled `primary` style. The rail is also visible on the preview screen,
so that the customer can jump directly to a section from there.

The style is not a bespoke design but **M3 with the Forms palette**: this
provides all component behaviour for free (focus, hover and pressed states,
accessible contrasts) and automatically brings back the Forms design.

---

## 2. Token structure (M3)

Tokens follow the M3 arrangement: **reference → system → component**. In the
code, only system tokens end up as CSS custom properties; components refer
exclusively to tokens, never to hex codes.

### Colour roles (system tokens, light theme)

| Role                                 | Value     | Use in the app                                                                                                                         |
| ------------------------------------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `sys.color.primary`                  | `#673AB7` | Selections (radio/checkbox), focus underline, primary button, progress bar                                                             |
| `sys.color.on-primary`               | `#FFFFFF` | Text/icons on primary                                                                                                                  |
| `sys.color.surface`                  | `#F0EBF8` | Page background (Forms lavender)                                                                                                       |
| `sys.color.surface-container-lowest` | `#FFFFFF` | Card background                                                                                                                        |
| `sys.color.on-surface`               | `#1D1B20` | Question text, labels                                                                                                                  |
| `sys.color.on-surface-variant`       | `#49454F` | Placeholders ("Jouw antwoord"), help text                                                                                              |
| `sys.color.outline`                  | `#79747E` | Radio/checkbox border                                                                                                                  |
| `sys.color.outline-variant`          | `#DADCE0` | Card border, input underline, dividing lines                                                                                           |
| `sys.color.error`                    | `#B3261E` | Validation errors (used sparingly in the PoC)                                                                                          |
| `custom.color.success`               | `#188038` | Green check on completed cards _(custom role — M3 has no success role by default; recorded as a system token with the same contracts)_ |

### Typography (M3 type scale, Roboto)

| Role                              | Use                       |
| --------------------------------- | ------------------------- |
| `headline-small` (24/32, regular) | App title                 |
| `title-medium` (16/24, medium)    | Question text on the card |
| `body-large` (16/24)              | Answer text, input field  |
| `label-large` (14/20, medium)     | Buttons, checkbox labels  |

### Shape and elevation

- Cards: corner radius 8 px, elevation 0 (**outline-variant** border 1 px —
  Forms style, no shadow), padding 16 px. No frame around a group.
- Hover on card: state layer 8% in `on-surface`; focus: 2 px `primary` outline.
- Buttons: `shape-corner-full` (pill), in accordance with M3 filled/text
  buttons.

---

## 3. Anatomy of a card

```
┌──────────────────────────────────────────────┐
│                                   ✓          │ ◄ success check (only when validly completed)
│  Wat is je volledige naam?                   │ ◄ title-medium
│                                              │
│  Jouw antwoord______________________         │ ◄ filled text field
└──────────────────────────────────────────────┘
```

- **Check:** Material Symbol `check_circle` in `custom.color.success`, 20 px,
  top right, `aria-label="Ingevuld"`. Fade-in 150 ms. Appears as soon as the
  card is valid (text non-empty; radio/select/pick list: ≥ 1 choice; year: four
  digits within `min`/`max`).
- **Spacing:** cards 12 px below one another; question → answer 12 px; radio
  options 8 px apart. The same distances apply within a group.

---

## 4. Components (M3 per question type)

| Question type    | M3 component                                  | Details                                                                                                                                                                                                                                     |
| ---------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Short/long text  | **Filled text field**                         | Underline style as in Forms: underline 1 px `outline-variant`, 2 px `primary` on focus; placeholder in `on-surface-variant`                                                                                                                 |
| Single choice    | **Radio button**                              | 20 px, border `outline`; selected: dot in `primary`; the label is clickable; click area ≥ 44×44 px                                                                                                                                          |
| Year             | **Text field with digit mask**                | `<input type="text" inputmode="numeric" maxlength="4">`: four digits, no spinners or scrolling behaviour. Placeholder `JJJJ`. Error message below the field for an invalid year. Applies to the graduation year and the certificate year.   |
| Free input       | **Textarea**                                  | Skills: one per line, no selection list. The placeholder gives at most an example.                                                                                                                                                          |
| Period "from–to" | Two date pickers + **Checkbox "tot nu"**      | Native `<input type="date">`; checked = second field disabled (`outline-variant`) and `tot = "heden"` recorded                                                                                                                              |
| Photo            | **Avatar** + **Filled tonal button**          | Round preview 64 px, button "Foto kiezen"; removal via the `close` symbol on the preview. Half-width card, so that the contact grid has no empty cell.                                                                                      |
| Primary action   | **Filled button**                             | Container `primary`, label `on-primary`, pill shape                                                                                                                                                                                         |
| Secondary action | **Text button**                               | Label in `primary`                                                                                                                                                                                                                          |
| Progress         | **Linear progress indicator** + **step rail** | At the top of the content column; track `surface-container-highest`, bar `primary`; percentage = proportion of completed cards. On the left (desktop) or above (narrow) is the clickable step rail, so that the customer can jump directly. |

State layers everywhere in accordance with M3: hover 8%, focus/pressed 12%, in
`on-surface` (on cards) or `primary` (on selections and buttons).

---

## 5. States

| State                | Visual                                       |
| -------------------- | -------------------------------------------- |
| Empty                | Neutral card, no check                       |
| Validly completed    | Green check at the top right                 |
| Error (needed later) | Underline in `error` + error text in `error` |

The resume screen and shutdown screen use the same card approach: one card, one
question, buttons one below the other.

---

## 6. Accessibility

- Contrast: `on-surface` on white = 15+:1; `primary` (#673AB7) on white ≈ 6:1 —
  WCAG AA achieved.
- The check is never the only information carrier: `aria-label="Ingevuld"` + the
  progress bar report the status to screen readers.
- Full keyboard navigation; focus order card by card; visible focus outline in
  `primary`. The step rail consists of ordinary buttons with
  `aria-current="step"` on the active step.
- Click area of all choice elements ≥ 44×44 px.

---

## 7. Assets and implementation notes

- **Offline mandatory:** the app runs locally and must not make any external
  calls — therefore no Google CDN links (not even
  `<link href="fonts.googleapis…">`). This is also the GDPR-safe route: loading
  Google fonts from their CDN sends IP addresses to Google and has already led
  to a complaint in the EU.
- **Icons:** the implemented check/add icons are inline SVG paths in the Preact
  components, so no icon-font dependency or network font is needed.
- **Logo:** a white document with a profile silhouette on a purple background.
  The shapes are large and flat, so that the brand mark remains legible at
  favicon and dock size. `src/ui/favicon.svg` is the vector source;
  `assets/icons/` contains the rendered app icons.
- **Roboto:** the current stylesheet uses the local system stack
  (`"Roboto", "Segoe UI", system-ui, -apple-system, sans-serif`) without
  downloading or bundling Roboto. The Roboto look is therefore approximate on
  systems without that font; no external font request is acceptable.
- `tokens.css` contains only the system tokens (§2); component classes refer
  only to tokens.
- Cards are small typed Preact field components behind the `AnswerField`
  dispatch; shared chrome (shell, rail, dialogs, buttons) lives in separate
  components.
- Layout: two-column card grid on wide screens, one column on narrow screens;
  the wizard shell is at most 1120 px wide.
- The browser storage choice is a card with `aria-live="polite"`: temporary is
  the default, **Bewaar op dit apparaat** is the opt-in action, withdrawal asks
  confirmation and failures appear inline with `role="alert"`.
- Deviations from M3 (for example card border at elevation 0 instead of
  elevation) are noted with the component as a deliberate Forms adaptation — not
  as a bug.

---

## 8. PDF template (separate from the wizard)

The PDF template is a separate design and follows
`docs/voorbeeld-sjabloon-cv.jpg`, not the M3 tokens of the wizard:

- Dark header band with name and job title; round photo at the top left.
- **Grey sidebar** from the left page edge to the bottom of the band, over the
  full height of the page. The sidebar is 184 pt wide (31% of the A4 width); the
  text within it keeps 20 pt distance from both edges.
- **Name and job title** are left-aligned on the edge of the right column, not
  centred. They are therefore vertically aligned with the content on the right.
- Two columns: on the left contact, skills, languages and certificates; on the
  right profile, work experience and education. The right column starts after
  the sidebar plus 20 pt spacing and keeps a 40 pt margin on the right.
- **Section headings without a bullet:** only the title in capitals and a thin
  line. The content (skills, tasks) uses ordinary bullets.
- **Only languages** receive a level as dots (five dots, filled according to
  level). Skills receive ordinary bullets.
- **No references** in the template; certificates take that place.
- If the customer has a driving licence, it appears as a line in the contact
  block: `Rijbewijs: B — Nederland`. Without a driving licence, the line is
  omitted.
- Empty sections are skipped; long texts wrap within the column.

---

## 9. Preview before export

The preview is a **real PDF preview**, not an HTML approximation: the shared PDF
renderer produces the same bytes as the export and the UI displays them in an
`<iframe>` with a blob URL. Desktop renders through its binding; the browser
renders locally. The preview is read-only.

- **Overflow:** if the content does not fit on one page, the preview shows a
  clear warning with the page number. Multiple pages are always allowed; one
  page is the ideal.
- **Adjusting:** the customer only adjusts **content** — shortening text,
  removing items or switching off a section. The formatting (font, colour,
  column width) remains fixed.
- **Back to the wizard:** from the preview, the customer returns to the relevant
  step; the preview refreshes after every change.
- **Export:** the button "Opslaan als PDF" uses exactly the same PDF bytes as
  the preview and never clears anything. A current successful export is required
  before the finish button becomes enabled; editing afterwards makes that export
  stale.
- **Confirmation:** "Afronden en gegevens wissen" opens an M3 basic dialog
  (shape 28 px, title 24 px, supporting text, actions at the bottom right) with
  "Annuleren" and "Ja, afronden". The warning says that finishing itself saves
  no PDF, that the data will be removed from the computer and that an earlier
  exported PDF can be reopened for further editing. Cancelling or Escape aborts
  completion; the focus remains in the dialog and then returns to the button.
