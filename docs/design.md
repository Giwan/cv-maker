# Design document - CV-maker PoC (wizard style)

_Version 2.2 - 25 November 2026. Design system: **Material Design 3**
(m3.material.io), with the Google Forms look as the starting point: purple as
the primary colour, cards with an outline, filled text fields._

_As-built for the current wizard; the same components serve the desktop webview
and the browser/PWA. Storage permission and export semantics:
[privacy-and-storage.md](privacy-and-storage.md) and
[pwa-contracts.md](pwa-contracts.md)._

## 1. Design principle

One question = one **card**: question + answer element. Validly completed cards
show a **green check** top right (Material Symbol `check_circle`).

**Interaction model (decided): hybrid.** One **step** per screen, several cards
per step in a **two-column grid**; the form scrolls within the step. Short
questions take half the width; long ones (textarea, period) take the full width.
Photos, rating, date and year take half. Staff read along; the customer never
sees a wall of all questions. The progress bar counts steps, not cards. **No
cards within cards:** a **group** (e.g. work experience) is a section with a
heading and a card grid underneath; the group itself has no frame.

### Layout: desktop first

Desktop-first application; the desktop window is 1120 × 900 px by default and
the browser uses the same breakpoints.

| Width    | Layout                                                                                                                                                                                                                        |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ≥ 900 px | **Two columns:** left a **step rail** of 240 px with all steps one below the other (`position: sticky`), right the content. The rail never scrolls horizontally; all steps remain visible. The whole is at most 1120 px wide. |
| < 900 px | **One column:** the rail becomes a horizontal row above the content, scrolling horizontally if needed.                                                                                                                        |
| < 560 px | Cards become one column; navigation buttons stack.                                                                                                                                                                            |

The step rail is a `nav` with `aria-label="Stappen"`; each step is a button with
number and title, the active step has `aria-current="step"` and the filled
`primary` style. The rail stays visible on the preview screen so the customer
can jump to a section.

The style is M3 with the Forms palette: component behaviour (focus, hover,
pressed, accessible contrasts) comes for free.

## 2. Token structure (M3)

Tokens follow **reference → system → component**. Only system tokens become CSS
custom properties; components refer to tokens, never hex codes.

### Colour roles (light theme)

| Role                                 | Value     | Use in the app                                                                                           |
| ------------------------------------ | --------- | -------------------------------------------------------------------------------------------------------- |
| `sys.color.primary`                  | `#673AB7` | Selections, focus underline, primary button, progress bar                                                |
| `sys.color.on-primary`               | `#FFFFFF` | Text/icons on primary                                                                                    |
| `sys.color.surface`                  | `#F0EBF8` | Page background (Forms lavender)                                                                         |
| `sys.color.surface-container-lowest` | `#FFFFFF` | Card background                                                                                          |
| `sys.color.on-surface`               | `#1D1B20` | Question text, labels                                                                                    |
| `sys.color.on-surface-variant`       | `#49454F` | Placeholders (“Jouw antwoord”), help text                                                                |
| `sys.color.outline`                  | `#79747E` | Radio/checkbox border                                                                                    |
| `sys.color.outline-variant`          | `#DADCE0` | Card border, input underline, dividing lines                                                             |
| `sys.color.error`                    | `#B3261E` | Validation errors (used sparingly)                                                                       |
| `custom.color.success`               | `#188038` | Green check _(custom role - M3 has no success role; recorded as a system token with the same contracts)_ |

### Typography (M3 type scale, Roboto)

| Role                              | Use                       |
| --------------------------------- | ------------------------- |
| `headline-small` (24/32, regular) | App title                 |
| `title-medium` (16/24, medium)    | Question text on the card |
| `body-large` (16/24)              | Answer text, input field  |
| `label-large` (14/20, medium)     | Buttons, checkbox labels  |

### Shape and elevation

- Cards: radius 8 px, elevation 0 (**outline-variant** border 1 px - Forms
  style, no shadow), padding 16 px. No frame around a group.
- Hover on card: state layer 8% `on-surface`; focus: 2 px `primary` outline.
- Buttons: `shape-corner-full` (pill), per M3 filled/text buttons.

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
- **Spacing:** cards 12 px apart; question → answer 12 px; radio options 8 px.
  Same distances within a group.

## 4. Components (M3 per question type)

| Question type    | M3 component                                  | Details                                                                                                                                                                                  |
| ---------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Short/long text  | **Filled text field**                         | Underline 1 px `outline-variant`, 2 px `primary` on focus; placeholder `on-surface-variant`                                                                                              |
| Single choice    | **Radio button**                              | 20 px, border `outline`; selected: dot in `primary`; label clickable; click area ≥ 44×44 px                                                                                              |
| Year             | **Text field with digit mask**                | `<input type="text" inputmode="numeric" maxlength="4">`: four digits, no spinners. Placeholder `JJJJ`. Error message below for invalid year. Applies to graduation and certificate year. |
| Free input       | **Textarea**                                  | Skills: one per line, no selection list. Placeholder gives at most an example.                                                                                                           |
| Period “from–to” | Two date pickers + **Checkbox “tot nu”**      | Native `<input type="date">`; checked = second field disabled (`outline-variant`) and `tot = "heden"` recorded                                                                           |
| Photo            | **Avatar** + **Filled tonal button**          | Round preview 64 px, “Foto kiezen”; removal via `close` symbol on the preview. Half-width card so the contact grid has no empty cell.                                                    |
| Primary action   | **Filled button**                             | Container `primary`, label `on-primary`, pill                                                                                                                                            |
| Secondary action | **Text button**                               | Label in `primary`                                                                                                                                                                       |
| Progress         | **Linear progress indicator** + **step rail** | Track `surface-container-highest`, bar `primary`; percentage = completed cards. Step rail clickable for direct jumps.                                                                    |

State layers per M3: hover 8%, focus/pressed 12%, in `on-surface` (cards) or
`primary` (selections, buttons).

## 5. States

| State                | Visual                                       |
| -------------------- | -------------------------------------------- |
| Empty                | Neutral card, no check                       |
| Validly completed    | Green check top right                        |
| Error (needed later) | Underline in `error` + error text in `error` |

Resume and shutdown screens use the same card approach: one card, one question,
buttons stacked.

## 6. Accessibility

- Contrast: `on-surface` on white = 15+:1; `primary` (#673AB7) on white ≈ 6:1,
  meeting WCAG AA.
- The check is never the only carrier: `aria-label="Ingevuld"` plus the progress
  bar report status to screen readers.
- Full keyboard navigation; focus order card by card; visible `primary` focus
  outline. Rail buttons have `aria-current="step"`.
- Click area of all choice elements ≥ 44×44 px.

## 7. Assets and implementation notes

- **Offline mandatory:** no external calls - no Google CDN links, including
  fonts. Loading Google fonts sends IP addresses to Google and has already led
  to an EU complaint; this is also the GDPR-safe route.
- **Icons:** inline SVG paths in the Preact components; no icon-font or network
  font dependency.
- **Logo:** white document with profile silhouette on purple; legible at
  favicon/dock size. `src/ui/favicon.svg` is the vector source; `assets/icons/`
  holds rendered app icons.
- **Roboto:** stylesheet uses the local system stack
  (`"Roboto", "Segoe UI",
  system-ui, -apple-system, sans-serif`); Roboto is
  not downloaded or bundled, so the look is approximate where absent. No
  external font request is acceptable.
- `tokens.css` holds only system tokens (§2); components refer only to tokens.
- Cards are small typed Preact field components behind the `AnswerField`
  dispatch; shared chrome (shell, rail, dialogs, buttons) is separate.
- Layout: two-column card grid on wide screens, one column on narrow; wizard
  shell ≤ 1120 px.
- The browser storage choice is a card with `aria-live="polite"`: temporary is
  default, **Bewaar op dit apparaat** is the opt-in, withdrawal asks
  confirmation, failures appear inline with `role="alert"`.
- Deviations from M3 (e.g. card border at elevation 0) are deliberate Forms
  adaptations, noted per component - not bugs.

## 8. PDF template (separate from the wizard)

The PDF template is a separate design following
`docs/voorbeeld-sjabloon-cv.jpg`, not the M3 tokens:

- Dark header band with name and job title; round photo top left.
- **Grey sidebar** from the left page edge to the bottom of the band, full page
  height. 184 pt wide (31% of A4); text keeps 20 pt from both edges.
- **Name and job title** left-aligned on the right column edge - vertically
  aligned with the right content, not centred.
- Two columns: left contact, skills, languages, certificates; right profile,
  work experience, education. Right column starts after sidebar + 20 pt and
  keeps a 40 pt right margin.
- **Section headings without bullets:** capitals + thin line; content uses
  ordinary bullets.
- **Only languages** get a level as five dots (filled per level); skills get
  bullets.
- **No references** in the template; certificates take that place.
- Driving licence appears as `Rijbewijs: B - Nederland` in the contact block;
  omitted without one.
- Empty sections skipped; long texts wrap within the column.

## 9. Preview before export

The preview is a **real PDF preview**, not an HTML approximation: the shared
renderer produces the same bytes as export and the UI shows them in an
`<iframe>` with a blob URL (desktop via binding, browser locally). Read-only.

- **Overflow:** content exceeding one page shows a clear warning with the page
  number. Multiple pages always allowed; one page is the ideal.
- **Adjusting:** the customer adjusts **content** only - shorten text, remove
  items, switch off a section. Formatting stays fixed.
- **Back to wizard:** return to the relevant step; preview refreshes after every
  change.
- **Export:** “Opslaan als PDF” uses exactly the preview bytes and never clears
  anything. A current successful export is required before finish enables;
  editing afterwards makes it stale.
- **Confirmation:** “Afronden en gegevens wissen” opens an M3 basic dialog
  (shape 28 px, title 24 px, supporting text, actions bottom right) with
  “Annuleren” and “Ja, afronden”. The warning says finishing itself saves no
  PDF, data will be removed, and an earlier exported PDF can be reopened.
  Cancelling or Escape aborts; focus stays in the dialog then returns to the
  button.
