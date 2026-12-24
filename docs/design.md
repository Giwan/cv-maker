# Design document - CV-maker

_Version 3.1. The **Macaw & Sand** editorial system is the canonical direction
for the public information site and the application shell - top bar, step rail,
cards, dialogs and preview surfaces all use its tokens, self-hosted fonts and
trace-paper surfaces. The numbered sections below remain the as-built
specification for wizard behaviour and component anatomy._

_As-built wizard behaviour serves the desktop webview and the browser/PWA.
Storage permission and export semantics:
[privacy-and-storage.md](privacy-and-storage.md) and
[pwa-contracts.md](pwa-contracts.md)._

## Editorial system - Macaw & Sand

### Scope and principle

The editorial system pairs quiet consumer-software ergonomics with classic
editorial layout and warm archival paper tones. It applies to the public
information site and to the application shell: the same cobalt primary, gold
accents, trace-paper panels, self-hosted fonts and hairline rules now style the
wizard, editor, dialogs and preview surfaces. The numbered sections below keep
their behavioural contracts; where they name a colour or font, the editorial
tokens in §2 win.

The visual idea is warm sand paper under translucent trace-paper UI. The desk is
`#EFECE6`; navigation, editorial panels and the footer use white at roughly
`50-60%` opacity with soft 10% ink hairlines. Crisp opaque white is reserved for
the printed CV artifact and its preview. Colour is restrained: **Macaw Cobalt**
`#144B94` anchors primary actions, active navigation, structural top rules, step
numbers and icons, while **Macaw Gold** `#FFD23F` marks the hero status pill and
selective accents.

### Colour

| Role                     | Value                              | Use                                                                |
| ------------------------ | ---------------------------------- | ------------------------------------------------------------------ |
| Desk/background          | `#EFECE6`                          | warm archival sand page surface                                    |
| Trace panel              | `#FFFFFF` at 50-60%                | navigation strip, editorial panels, footer                         |
| Recessed surface         | `#F5F3EE`                          | quiet fills and hover-adjacent surfaces                            |
| Ink                      | `#181715`                          | primary text and strong rules                                      |
| Secondary ink            | `#5A5853`                          | secondary text, metadata, inactive navigation                      |
| Hairline                 | `rgb(24 23 21 / 10%)` or `#E2DFD7` | structural dividers and panel borders                              |
| Primary cobalt           | `#144B94`, hover `#0F3A75`         | primary actions, active navigation, step numbers, top rules, icons |
| Accent gold              | `#FFD23F`, ink `#0F1A2B`           | hero status pill and selective editorial accents                   |
| Illustrative cobalt/gold | `#0077C8`, `#0088E8`, `#FFD100`    | isometric PDF illustration only                                    |

Never use cobalt or gold for body copy. The printed CV artifact remains opaque
`#FFFFFF` so it reads as paper rather than interface. Dark roles exist in the
source system, but no dark theme is implemented for the static public site; do
not enable `prefers-color-scheme` output until contrast, imagery and focus
states are verified.

### Typography

**Plus Jakarta Sans** carries display and section headlines. **Inter** carries
navigation, UI labels, body copy and metadata. Newsreader remains reserved for
the candidate name on the printed CV artifact.

| Role                   | Specification                                          |
| ---------------------- | ------------------------------------------------------ |
| Display, desktop       | Plus Jakarta Sans 700, 52/54, tracking about -0.03 em  |
| Display, mobile        | Plus Jakarta Sans 700, 34/36, tracking about -0.024 em |
| Headline large         | Plus Jakarta Sans 700, 28/32                           |
| Headline medium        | Inter 600, 18/24                                       |
| Title medium           | Inter 600, 15/22                                       |
| Body large             | Inter 400, 16/26                                       |
| Body medium            | Inter 400, 14/22                                       |
| Body small             | Inter 400, 12/18                                       |
| Label large            | Inter 500, 13/18                                       |
| Label medium uppercase | Inter 500-600, 12/16, tracking 1.1 px                  |

### Layout and spacing

- Landing pages use a centred `1152px` editorial spread.
- The home hero uses an asymmetric `1fr / 360px` split with generous separation;
  it collapses to one column below the desktop breakpoint.
- Editorial sections use magazine columns divided by hairlines rather than boxed
  card grids.
- The home step list forms one translucent trace-paper panel. The enlarged CV
  preview stands opposite it as crisp opaque paper, so the artifact carries the
  visual proof.
- The web workspace target remains a three-zone grid: `220px` step rail,
  flexible form workspace and `380px` live preview on wide screens.
- Spacing uses the shared `--space-*` scale in `site/design-tokens.css` on a 4
  px base unit. Margin, padding and gap declarations use `var(--space-*)`, `0`,
  `auto` or CSS-wide keywords; fluid roles such as page gutters, hero separation
  and panel padding are named tokens rather than repeated `clamp()` formulas.
  The conventions scanner rejects other spacing literals.

### Elevation, shape and motion

- Drop shadows are forbidden. Hierarchy comes from translucency, paper contrast
  and hairlines.
- Structural paper sheets and editorial dividers have square edges. Controls use
  8 px rounding where recessed and full pills for actions.
- Transitions are quiet colour/focus feedback around 120 ms. Nothing bounces,
  floats or pulses. Honour `prefers-reduced-motion`.

### Voice, iconography and illustration

- Tone is honest, calm and transparent: state what happens locally and what does
  not, without hype.
- Headings and navigation use sentence case. Short section labels may use
  uppercase tracked Inter.
- Material Symbols Outlined icons are small cobalt scanning aids, never
  decoration.
- The exploded isometric PDF illustration floats directly on the sand surface
  without a card, frame or explanatory wrapper.
- Use translucent trace paper for UI panels; keep the CV sheet and
  `Fictief voorbeeld` preview crisp opaque white.
- Do not use drop shadows, gradient blobs, nested cards or stark opaque white
  landing-page panels where trace paper would soften the contrast.

---

## 1. Design principle 🎯

One question = one **card**: question + answer element. Validly completed cards
show a **green check** top right (Material Symbol `check_circle`).

**Interaction model (decided): hybrid.** One **step** per screen, several cards
per step in a **two-column grid**; the form scrolls within the step. Short
questions take half the width; long ones (textarea, period) take the full width.
Photos, rating, date and year take half. Staff read along; the customer never
sees a wall of all questions. The progress bar counts steps, not cards. **No
cards within cards:** a **group** (e.g. work experience) is a section with a
heading and a card grid underneath; the group itself has no frame.

### Layout: desktop first - an app shell

The wizard uses a **fixed application shell**: the window never scrolls. A quiet
**top bar** stays at the top, a **step rail** stays on the left, and only the
**main column** scrolls, like familiar desktop apps. The top bar holds the
brand, the step count ("Stap N van 7"), a segmented progress indicator along its
bottom edge, the language switcher, the "Voorbeeld" toggle and the
Vorige/"Volgende: ‹title›" buttons. One segment represents each step: completed
segments are `primary`, the current segment is gold and taller, and upcoming
segments use `surface-input`. The language switcher is a quiet segmented radio
pair, not a dropdown: both available endonyms stay visible and the inactive
language is one direct tap away. Below 560 px the pair compacts to `NL` / `EN`
so the bar keeps room for navigation. The brand-only top bar appears on every
screen (start, wizard, preview, done, editor), so the app always feels like one
application. A thin wrapper keeps the flex height chain intact between the app
root and the shell.

Desktop-first application; the desktop window is 1120 × 900 px by default and
the browser uses the same breakpoints.

| Width          | Layout                                                                                                                                                                                                                                                                                    |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ≥ 1280 px (xl) | **Three zones:** step rail of 220 px on the left, the scrolling main column in the middle, a **live preview rail** on the right (380 px by default, resizable 300-720 px). All fixed except the main column.                                                                              |
| 900-1279 px    | **Two zones:** step rail + main column. The preview is **not** shown beside the input; a "Voorbeeld" button in the top bar opens it as a side panel (see §9).                                                                                                                             |
| < 900 px       | The rail leaves the layout and becomes a **fly-out drawer** from the left: a menu button at the left of the top bar opens the full sidebar (steps, storage control, Opnieuw) over a dimming scrim; it closes on step choice, scrim tap, Escape or ×. The preview stays behind the button. |
| < 560 px       | Cards become one column; the top bar compacts (no Vorige - the drawer covers backward navigation - smaller buttons, truncated "Volgende" title).                                                                                                                                          |

Below 900 px the top bar hides the "Stap N van 7" text (the in-content "N / 7"
counter keeps that information) while the segmented indicator remains visible.
Long "Volgende" titles truncate with an ellipsis, so the bar never overflows.
The drawer mirrors the preview panel exactly: the same slide-over interaction
from the other side, so narrow screens have one coherent fly-out idiom instead
of a second navigation pattern.

The step rail is a `nav` with `aria-label="Stappen"`; each step is an ordinary
button with a number and the title; the **active step is a connected paper tab**
(`aria-current="step"`): a full `surface-desk` background matching the main
column, a complete `hairline` border and a small folded corner. The shared
background connects the tab to the main column; the border and fold preserve the
selected shape without relying on colour alone. Once a step has begun it also
shows a small **fill tick**: a single tick when the required answers are done, a
double tick when every field is filled, so progress is visible without leaving
the step. The rail footer at the bottom-left holds the quiet **storage control**
(§4) above the **"Opnieuw" button**, separated by a hairline; in a plain browser
a **"Terug naar de website"** link sits below it and returns to the information
site - the way to leave the app. Because the drawer carries the whole sidebar,
the footer stays reachable at every width. The rail is also visible on the
preview screen, so that the customer can jump directly to a section from there.

The start screen shares the same editorial language without the rail: a hero
with a "Terug naar de website" link (web only) and a gold locality badge above
the display-size heading, then two trace-paper launcher panels (new CV with a
cobalt top rule and open PDF with a gold top rule), plus a three-column
reassurance strip that collapses on narrow screens. Stored-concept cards sit
between the launcher and the strip, constrained to the same measure as the hero.

Each wizard screen header shows the step title with a quiet **"N / 7" counter**
on the right and a hairline rule below - matching the reference's in-content
header. The visual progress indicator lives only in the top bar; the in-content
"N / 7" counter is a compact text label, not a second indicator.

The wizard uses the **Macaw & Sand** tokens in §2: cobalt primary, gold accents,
trace-paper chrome and the self-hosted Inter / Plus Jakarta Sans pairing bundled
under `src/ui/fonts/`. Component behaviour (focus, hover and pressed states,
accessible contrasts, state layers) is kept; the palette and typography follow
the editorial system.

---

## 2. Token structure 🎨

Tokens follow a three-level arrangement: **reference → system → component**. In
the code, only system tokens end up as CSS custom properties; components refer
exclusively to tokens, never to hex codes.

### Colour tokens (light theme)

Warm neutrals with a single cobalt primary, from the editorial system.
Components refer to token names, never to hex codes.

| Token                        | Value                    | Use in the app                                                                                      |
| ---------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------- |
| `color.primary`              | `#144B94`                | Primary button, focus ring, progress bar, active step marker, required `*`, step numbers            |
| `color.primary-hover`        | `#0F3A75`                | Hover/pressed state of the primary button                                                           |
| `color.on-primary`           | `#FFFFFF`                | Text/icons on primary                                                                               |
| `color.accent`               | `#FFD23F`, ink `#0F1A2B` | Selective accents only (e.g. the A4 badge, text selection)                                          |
| `color.surface-desk`         | `#EFECE6`                | Page background, main column, preview rail background and the selected step tab                     |
| `color.surface-panel`        | `#FFFFFF`                | Cards, dialogs and crisp paper surfaces                                                             |
| `color.panel-trace`          | `#FFFFFF` at 55-60%      | Translucent chrome in the flow: top bar, step rail. Floating overlays stay opaque                   |
| `color.surface-input`        | `#F5F3EE`                | Recessed inputs, neutral fills, progress track                                                      |
| `color.surface-hover`        | `#EAE6DE`                | Hover state on neutral controls                                                                     |
| `color.on-surface`           | `#181715`                | Question text, labels, headings                                                                     |
| `color.on-surface-secondary` | `#5A5853`                | Placeholders, help text, secondary labels                                                           |
| `color.hairline`             | `#E2DFD7`                | Card borders and quiet dividers                                                                     |
| `color.ink-hairline`         | `rgb(24 23 21 / 10%)`    | Structural chrome rules (top bar, rail, headers)                                                    |
| `color.ink-rule`             | `#181715`                | Strong rules, e.g. the header rule inside the A4 preview                                            |
| `custom.color.success`       | `#17613A`                | Green check on completed cards _(custom role - recorded as a system token with the same contracts)_ |

### Typography

The app uses the same self-hosted pairing as the public site, bundled as woff2
under `src/ui/fonts/` (OFL licence, `font-display: swap`, latin subset, zero
external requests - the offline/GDPR constraint in §7 still holds):

- **Plus Jakarta Sans** 600/700 - brand, screen titles, dialog titles.
- **Inter** 400/500/600 - navigation, labels, body copy, metadata.

Newsreader remains reserved for the candidate's name on the printed CV sheet
only. Sizes stay close to the current scale; the mockup's tighter tracking and
smaller body sizes are not ported.

### Shape and elevation

- Inputs: recessed fill (`surface-input`), no border, `rounded-lg`, focus =
  `surface-panel` background + 2 px `primary` ring.
- Cards/panels: corner radius 8 px, **hairline** border 1 px `color.hairline`,
  no shadow. No frame around a group.
- Buttons: pill (`rounded-full`); primary = `primary`/`on-primary`, secondary =
  text or `surface-input` fill.
- Chrome (top bar, step rail) uses translucent trace-paper panels over the sand
  desk; cards and dialogs stay crisp white. The selected rail item shares the
  main column's `surface-desk` background, with a full `hairline` border and a
  folded corner, never a shadow. Drop shadows are forbidden because hierarchy
  comes from translucency, paper contrast and hairlines.
- Translucency only works over the uniform desk. When chrome leaves the flow and
  floats over arbitrary content - the step-rail drawer below 900 px, the preview
  rail below 1280 px - the surface switches to an opaque token: `surface-panel`
  for the drawer, `surface-desk` for the preview rail.
- Stacking is a named scale: `--z-preview-actions` (10) through `--z-skip-link`
  (40) in `:root`; elements never take a numeric `z-index`. Scrims and backdrop
  tints are tokens too: `--scrim` and `--selection` derive their hue from
  `--on-surface` and `--gold` via `color-mix`.
- Hover on neutral controls: `surface-hover`; state layers stay in `on-surface`
  (8% hover, 12% focus/pressed).

---

## 3. Anatomy of a card 🧩

```
┌──────────────────────────────────────────────┐
│                                   ✓          │ ◄ success check (only when validly completed)
│  Wat is je volledige naam?                   │ ◄ title-medium
│                                              │
│  Jouw antwoord______________________         │ ◄ recessed input field
└──────────────────────────────────────────────┘
```

- **Check:** Material Symbol `check_circle` in `custom.color.success`, 20 px,
  top right, `aria-label="Ingevuld"`. Fade-in 150 ms. Appears as soon as the
  card is valid (text non-empty; radio/select/pick list: ≥ 1 choice; year: four
  digits within `min`/`max`).
- **Spacing:** cards 12 px apart; question → answer 12 px; radio options 8 px.
  Same distances within a group.

## 4. Components 🧱

| Question type    | Component                                           | Details                                                                                                                                                                                                                                   |
| ---------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Short/long text  | **Recessed text field**                             | Fill `surface-input`, no border, `rounded-lg`; focus = `surface-panel` + 2 px `primary` ring; placeholder in `on-surface-secondary`                                                                                                       |
| Single choice    | **Radio button**                                    | 20 px, border `hairline`; selected: dot in `primary`; the label is clickable; click area ≥ 44×44 px                                                                                                                                       |
| Year             | **Text field with digit mask**                      | `<input type="text" inputmode="numeric" maxlength="4">`: four digits, no spinners or scrolling behaviour. Placeholder `JJJJ`. Error message below the field for an invalid year. Applies to the graduation year and the certificate year. |
| Free input       | **Textarea**                                        | Skills: one per line, no selection list. The placeholder gives at most an example.                                                                                                                                                        |
| Period "from-to" | Month pickers + year fields + **Checkbox "tot nu"** | Per endpoint a month `<select>` and a year digit field (`YYYY` alone is allowed); checked = second endpoint disabled and `tot = "heden"` recorded                                                                                         |
| Photo            | **Avatar** + **Neutral pill button**                | Round preview 64 px, button "Foto kiezen" (`surface-input` fill, `surface-hover` on hover); removal via the `close` symbol on the preview. Half-width card, so that the contact grid has no empty cell.                                   |
| Primary action   | **Filled pill button**                              | Container `primary`, label `on-primary`, hover `primary-hover`                                                                                                                                                                            |
| Secondary action | **Text button**                                     | Label in `on-surface-secondary`, hover `on-surface`                                                                                                                                                                                       |
| Progress         | **Segmented step indicator** + **step rail**        | One segment per step: completed `primary`, current gold and taller, upcoming `surface-input`; percentage = current step number / total steps. The clickable step rail sits on the left (desktop) or in the drawer (narrow).               |

State layers everywhere: hover 8%, focus/pressed 12%, in `on-surface` (on cards)
or `primary` (on selections and buttons).

---

## 5. States ✅

| State                | Visual                                               |
| -------------------- | ---------------------------------------------------- |
| Empty                | Neutral card, no check                               |
| Validly completed    | Green check at the top right                         |
| Error (needed later) | Input ring/border in `error` + error text in `error` |

Resume and shutdown screens use the same card approach: one card, one question,
buttons stacked.

## 6. Accessibility ♿

- Contrast: `on-surface` (`#181715`) on white ≈ 15:1; `primary` (`#144B94`) on
  white ≈ 8:1 - WCAG AA achieved. `on-surface-secondary` (`#5A5853`) on white ≈
  7:1, also AA.
- The check is never the only information carrier: `aria-label="Ingevuld"` and
  the segmented progressbar report the status to screen readers. Segment
  graphics are `aria-hidden`; the progressbar keeps the numeric step text.
- Full keyboard navigation; focus order card by card; visible focus outline in
  `primary`. The step rail consists of ordinary buttons with
  `aria-current="step"` on the active step. Its full border and folded corner
  preserve the selected shape without colour alone.
- A skip link at the start jumps focus straight to the main column, so keyboard
  users bypass the rail and top bar in one Tab. Every step also repeats the
  Vorige/Volgende navigation in a footer bar, so a long step never requires a
  Shift+Tab journey back to the top.
- Fly-out panels (step drawer, preview panel) keep Tab inside while open, so
  focus cannot escape to the page behind the scrim.
- A small chord set covers the repeated actions: Ctrl+Alt with an arrow key
  moves a step, Ctrl+Alt+S saves the draft, Ctrl+Alt+E exports the PDF and `?`
  opens a dialog listing every binding. Chords never fire while focus sits in a
  text field. Scope:
  [keyboard-shortcuts.md](roadmap/done/keyboard-shortcuts.md).
- A listen button beside each step intro and question label speaks the text
  through the browser's speech synthesis in the resolved question language. The
  control renders only where speech synthesis exists and picks the closest
  available voice. Scope:
  [plain-language-and-comprehension.md](roadmap/done/plain-language-and-comprehension.md).
- Step rail entries and question cards carry decorative pictograms so the wizard
  can be scanned without reading every label. The icons are `aria-hidden` and
  never carry meaning alone; unknown step ids fall back to a generic help glyph.
  Scope:
  [plain-language-and-comprehension.md](roadmap/done/plain-language-and-comprehension.md).
- Click area of all choice elements ≥ 44×44 px.

## 7. Assets and implementation notes 🗂️

- **Offline mandatory:** the app runs locally and must not make any external
  calls - therefore no Google CDN links (not even
  `<link href="fonts.googleapis…">`). This is also the GDPR-safe route: loading
  Google fonts from their CDN sends IP addresses to Google and has already led
  to a complaint in the EU.
- **Icons:** the implemented check/add icons are inline SVG paths in the Preact
  components, so no icon-font dependency or network font is needed.
- **Logo:** a white document with a gold profile silhouette on a cobalt
  background. The shapes are large and flat, so that the brand mark remains
  legible at favicon and dock size. `src/ui/favicon.svg` is the vector source;
  `assets/icons/` contains the rendered app icons, regenerated from it.
- **Fonts:** self-hosted woff2 under `src/ui/fonts/` - Inter 400/500/600 and
  Plus Jakarta Sans 600/700 with the OFL licence, the same files the public site
  uses under `site/fonts/`. Vite bundles them as local assets; no external font
  request is made or acceptable (see the offline/GDPR note above).
- `site/design-tokens.css` owns the shared `--space-*` scale and fluid spacing
  roles. `src/ui/app-styles.css` and `site/site.css` consume it through their
  stylesheet links and refer only to tokens.
- Cards are small typed Preact field components behind the `AnswerField`
  dispatch; shared chrome (shell, rail, dialogs, buttons) lives in separate
  components.
- Layout: two-column card grid on wide screens, one column on narrow screens;
  the wizard uses the available width (three zones on ≥ 1280 px, see §1).
- The browser storage control is deliberately quiet: a small footnote in the
  rail footer with `aria-live="polite"`, not a card in the step content. PDF
  export is the primary way to keep a CV; on-device saving is a secondary opt-in
  convenience and may never look pushed. A one-line state text is always
  visible, **Bewaar op dit apparaat** is a small outlined opt-in button,
  withdrawal is an even quieter text button that asks confirmation, and failures
  appear inline with `role="alert"`.
- Deliberate deviations from the earlier M3/Forms design (hairline borders
  instead of outlines, recessed inputs instead of underlines, cobalt primary
  instead of purple, trace-paper chrome instead of solid panels) are recorded
  here - not as bugs.

---

## 8. PDF template (separate from the wizard) 📄

The PDF template is a separate design and follows
`docs/voorbeeld-aletta-jacobs-cv-nl.jpeg`, not the tokens of the wizard - the
palette update in §2 applies to the wizard UI only and must not change the PDF
output:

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

### Template variants

The layout above is the `classic` template and the default. Eight variants reuse
the same renderer with a different theme (palette and layout settings):

| Id               | Difference from `classic`                           |
| ---------------- | --------------------------------------------------- |
| `classic`        | None; matches the reference image.                  |
| `classic-right`  | Sidebar, photo and columns mirrored to the right.   |
| `teal`           | Teal band and accents, lighter sidebar, 96 pt band. |
| `teal-right`     | `teal` with the sidebar on the right.               |
| `burgundy`       | Burgundy band and accents, warm-grey sidebar.       |
| `burgundy-right` | `burgundy` with the sidebar on the right.           |
| `forest`         | Forest-green band and accents, sage sidebar.        |
| `forest-right`   | `forest` with the sidebar on the right.             |
| `minimal`        | Light linen band, charcoal accents, 96 pt band.     |

The client picks a variant on the template page, opened with the "Template"
button in the sidebar footer; it is never a wizard step. The page replaces the
step content while the preview rail stays visible, and choosing a step closes
it. Themes and the registry live in `src/pdf/templates/`; the stored id is
described in [data-model.md](data-model.md) §4.1. A future template with its own
layout adds a renderer to the registry.

## 9. Preview before export 👁

**Placement:** on wide screens (≥ 1280 px) the preview lives in the right-hand
**live preview rail** (380 px column in the fixed shell, A4 aspect) beside the
main column. The rail's left edge carries a drag handle: dragging it or using
the arrow keys resizes the column between 300 and 720 px, and the chosen width
persists on the device. Its header shows the "Live voorbeeld" title with a quiet
**A4 badge** and the × close control. It shows the same real PDF render as the
export - debounced on each change, with the previous render staying visible
while the next one is generated. The rail **closes on wide screens too**: the ×
button collapses the column and the "Voorbeeld" toggle appears in the top bar to
bring it back. When there is not enough screen real estate, the preview starts
**hidden behind that "Voorbeeld" button**: it opens the same rail as a fixed
side panel. The panel closes with the familiar **× icon button** (aria-label
"Sluiten") or, as a panel, Escape. Focus follows the standard disclosure
pattern: it enters the panel only when the customer activated the toggle, and
returns to the toggle only when it was inside the closing panel, so
availability- or navigation-driven changes never steal focus. The rail only
renders while it is actually visible - when the column or panel is closed, no
PDF is generated.

The preview is a **real PDF preview**, not an HTML approximation: the shared PDF
renderer produces the same bytes as the export and the UI displays them in an
`<iframe>` with a blob URL. Desktop renders through its binding; the browser
renders locally. The preview is read-only.

- **Overflow:** if the content does not fit on one page, the preview shows a
  clear warning with the page number. Multiple pages are always allowed; one
  page is the ideal.
- **Adjusting:** the customer only adjusts **content** - shortening text,
  removing items or switching off a section. The formatting (font, colour,
  column width) remains fixed.
- **Back to the wizard:** from the preview, the customer returns to the relevant
  step; the preview refreshes after every change.
- **Export:** the button "Opslaan als PDF" uses exactly the same PDF bytes as
  the preview and never clears anything. A current successful export is required
  before the finish button becomes enabled; editing afterwards makes that export
  stale.
- **Confirmation:** "Afronden en gegevens wissen" opens a basic dialog (title 24
  px, supporting text, actions at the bottom right) with "Annuleren" and "Ja,
  afronden". The warning says that finishing itself saves no PDF, that the data
  will be removed from the computer and that an earlier exported PDF can be
  reopened for further editing. Cancelling or Escape aborts completion; the
  focus remains in the dialog and then returns to the button.
