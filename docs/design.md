# Design document - CV-maker

_Version 4.0. **ClearCV** is the canonical design system for the Preact
application: top bar, step rail, cards, dialogs, question editor and preview
surfaces. The public information site keeps **Macaw & Sand**, owned by
[public-site.md](public-site.md#editorial-design-). Implementation landmarks are
`src/ui/app-styles.css`, `src/ui-preact/` and `tests/clearcv-theme_test.ts`. The
numbered sections below remain the as-built specification for wizard behaviour
and component anatomy._

_As-built wizard behaviour serves the desktop webview and the browser/PWA.
Storage permission and export semantics:
[privacy-and-storage.md](privacy-and-storage.md) and
[pwa-contracts.md](pwa-contracts.md)._

## ClearCV application system

### Scope and principle

ClearCV gives each task a calm macOS workspace with one active step, one white
editor and one real PDF preview. It applies to the Preact application only. The
public information site and PDF export templates keep their own designs.

The interface uses `#F5F5F7` chrome, `#FFFFFF` editor and input surfaces, and
`#0052A3` for primary actions and active state. `#DCDCE0` hairlines and tonal
zones define hierarchy without translucent panels or decorative accents. Shadows
belong only to the A4 sheet and modal dialogs.

### Colour

| Role                | Value                              | Use                                                      |
| ------------------- | ---------------------------------- | -------------------------------------------------------- |
| Primary             | `#0052A3`, hover `#003E7E`         | Actions, active step, focus, progress and success toasts |
| Primary container   | `#E6F0FA`                          | Listen and quiet selected controls                       |
| Desk                | `#F5F5F7`                          | Sidebar, preview backdrop and grouped panels             |
| Panel               | `#FFFFFF`                          | Editor, inputs, surfaced cards and dialogs               |
| Input               | `#E3E3E8`                          | Segmented controls and neutral fills                     |
| Hover               | `#ECECEE`                          | Neutral hover and success notice surfaces                |
| Text                | `#1D1D1F`                          | Primary text                                             |
| Secondary text      | `#4A4A50`                          | Labels, help, metadata and completion icons              |
| Hairline            | `#DCDCE0`                          | Dividers and surfaced card borders                       |
| Interactive outline | `#7C7C82`                          | Controls and grouped field containers                    |
| Error               | `#B41B1B` / `#FDE8E8`              | Errors and destructive actions                           |
| Warning             | `#7A4A00` with an 8% tint on white | Update, tab and storage warnings                         |

### Dark mode colour

Dark mode activates via `prefers-color-scheme: dark`. The A4 preview sheet stays
white in both themes.

| Role                | Value                              | Use                                                      |
| ------------------- | ---------------------------------- | -------------------------------------------------------- |
| Primary             | `#AAC7FF`, hover `#C5D8FF`         | Actions, active step, focus, progress and success toasts |
| On-primary          | `#003064`                          | Text on primary buttons                                  |
| Primary container   | `#264778`                          | Listen and quiet selected controls                       |
| Desk                | `#131315`                          | Sidebar, preview backdrop and grouped panels             |
| Panel               | `#1F1F21`                          | Editor, inputs, surfaced cards and dialogs               |
| Input               | `#2A2A2C`                          | Segmented controls and neutral fills                     |
| Hover               | `#353437`                          | Neutral hover and success notice surfaces                |
| Text                | `#E4E2E4`                          | Primary text                                             |
| Secondary text      | `#C0C6D6`                          | Labels, help, metadata and completion icons              |
| Hairline            | `#414754`                          | Dividers and surfaced card borders                       |
| Interactive outline | `#8B91A0`                          | Controls and grouped field containers                    |
| Error               | `#FFB4AA` / `#930007`              | Errors and destructive actions                           |
| Warning             | `#FFB691` with an 8% tint on panel | Update, tab and storage warnings                         |

Primary blue is reserved for actions, active navigation, focus, progress and
success toasts, never body copy. The browser supplies the dark PDF viewer
chrome; the app does not imitate its controls.

Dark mode follows `prefers-color-scheme` with no manual toggle. The A4 preview
sheet stays white in both themes so the print preview remains accurate. Dark
tokens, contrast measurements and regression tests live in
`tests/clearcv-dark-theme_test.ts`.

The product owner approved the interactive outline deviation after the proposed
value missed 3:1 on two surfaces. Measurements and regression evidence live in
§6.

### Typography

**Inter** 400, 500, 600 and 700 carries every app role. **JetBrains Mono** 500
is restricted to file paths, qids and shortcut keycaps. PDF font roles stay in
§8, and Plus Jakarta Sans remains public-site only.

| Role     | Sizes                        | Use                            |
| -------- | ---------------------------- | ------------------------------ |
| Display  | 26 px desktop, 22 px compact | Screen and start titles        |
| Headline | 22 px and 18 px              | Section and card headings      |
| Title    | 17 px and 14 px              | Card, group and compact titles |
| Body     | 15 px, 13 px and 12 px       | Answers and supporting copy    |
| Label    | 14 px, 13 px and 12 px       | Fields, controls and metadata  |
| Mono     | 14 px and 12 px              | File paths, qids and keycaps   |

Screen titles use 1.25 line height and -0.02 em tracking; compact titles use
1.27. Card titles use 1.3 and body copy uses 1.6. Start headings balance and
start paragraphs use pretty wrapping where the browser supports it.

Font files, licensing and local bundling live in §7.

### Layout and spacing

§1 owns the workspace measures and responsive behaviour. Wizard, template and
question editor screens share the same narrow editor measure. Start screens use
their own wider launcher measure.

Question editor option fields span the full grid on wide screens and wrap on
compact screens. Shared spacing lives in `site/design-tokens.css`; components
consume `--space-*` tokens for margin, padding and gap rather than local
literals.

### Elevation, shape and motion

Shadows belong only to the A4 sheet and modal dialogs. Other surfaces use tonal
zones and 1 px hairlines. Inputs, selects and segmented controls use 6 px
corners; cards and fieldsets use 8 px; dialogs and the preview sheet use 10 px.
Sidebar rows are square with inset focus rings. Listen, add actions and toggle
switches use full pills. Button anatomy lives in
[components/button.html](components/button.html).

State feedback uses 120 ms with `ease-out`. Surfaces enter over 220 ms with
`cubic-bezier(0.2, 0, 0, 1)` and exit over 150 ms with
`cubic-bezier(0.3, 1, 1, 1)`. Dialog and toast entrances apply only when
`prefers-reduced-motion: no-preference` matches. The reduced-motion rule removes
transitions.

**Open gap:** dialog parents unmount on close, so dialog exit is immediate
rather than 150 ms. The product owner chose to preserve mounting and focus
behaviour. Closing the gap requires a presence refactor with focus and
reduced-motion tests. Toast notices persist until replaced, so no toast exit
occurs.

### Voice, iconography and illustration

- Storage copy follows runtime and consent state in
  [privacy-and-storage.md](privacy-and-storage.md). The interface never claims
  that unsaved data is saved automatically.
- Headings and navigation use sentence case. UI copy lives in the locale
  dictionaries and supports Nederlands and English.
- Inline SVG icons use Material Symbol paths. Step and question pictograms are
  decorative and `aria-hidden`; controls keep accessible labels.
- Listen uses speech synthesis where available. The Shortcuts dialog and
  [keyboard-shortcuts.md](roadmap/done/keyboard-shortcuts.md) own binding
  discovery.
- Editorial illustration belongs to
  [public-site.md](public-site.md#editorial-design-). The PDF template keeps its
  separate design in §8.

---

## 1. Design principle 🎯

One question = one **card**: question + answer element. Outside the Contact
details variant, validly completed cards show a **neutral check** top right. The
interaction model is hybrid: one **step** per screen, several cards per step in
a **responsive card grid**, and scrolling within the step. Short questions take
half the width; long ones take the full width. A **group** has a heading and a
card grid without a frame around the group. Progress counts steps, not cards.

Groups keep their heading accessible without duplicate visible chrome. Child
labels and help stay with their controls, and a grouped period hides only its
duplicate card title. Ordinary cards keep the standard title, Listen and check
path.

### Contact details variant

Contact details uses a compact presentation; every other step keeps the standard
card rules above.

- The photo comes first in a full-width surfaced composite card. An empty card
  offers Choose photo; an existing upload offers Hide photo or Show photo.
- First and last name share a full-width row with explicit labels and autofill
  tokens. Both inputs recompose the existing `basics.name` string answer.
- Job title spans the full row. Phone and email form one pair; city and driving
  licence details form the next pair.
- Compact icon labels replace the standard card head and check only on this
  step. Question help remains a visually hidden accessible description. The
  licence yes/no radio is hidden, while its details remain editable.

Photo visibility and its storage contract belong to
[data-model.md](data-model.md) §4.1.

### Layout: desktop first - an app shell

The wizard uses a **fixed application shell**: the window never scrolls. The top
bar and step rail stay fixed while the main column scrolls. The top bar holds
the non-wrapping CV-Maker brand, runtime-aware storage status, language switcher
and navigation. A thin primary progress fill runs along its bottom edge. The
progressbar exposes numeric step text to assistive technology. The screen header
leaves step progress to this indicator. Every screen shares this top bar.

Desktop-first application; the desktop window is 1120 × 900 px by default and
the browser uses the same breakpoints.

| Width          | Layout                                                                                                                                                                                                               |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ≥ 1280 px (xl) | **Three zones:** a 240 px step rail, the scrolling main column and a **live preview rail** on the right. The preview defaults to 440 px and resizes from 300 to 720 px. All zones stay fixed except the main column. |
| 900-1279 px    | **Two zones:** step rail + main column. The top-bar Preview button opens the preview as a side panel (see §9).                                                                                                       |
| < 900 px       | The rail becomes a **fly-out drawer** from the left. A menu button opens the full sidebar over a dimming scrim; it closes on step choice, scrim tap, Escape or ×. The preview stays behind its button.               |
| < 560 px       | Cards become one column. The top bar compacts, hides Vorige and truncates the Volgende title. The language pair compacts to `NL` / `EN`.                                                                             |

Card grids use one column when the editor cannot fit two `17rem` minimum tracks,
including when a resized preview narrows the editor. Full-width cards span every
available track. Photo actions wrap inside their card at narrow widths.

Below 900 px the top bar hides storage status. The accessible progress text
retains the step information. Long Volgende titles truncate with an ellipsis so
the bar never overflows. The drawer mirrors the preview panel with the same
slide-over interaction from the other side.

The step rail is a `nav` with a localised accessible label. Each step is an
ordinary button with an icon, title and metadata. The active step has a solid
primary fill, on-primary text and `aria-current="step"`, and shows only its
number, even when its answers are complete. Inactive completed steps show only a
status check; other inactive steps show only their number. The required versus
fully filled distinction stays in the accessible button label. The rail footer
groups template, storage, Shortcuts and start-over controls below a hairline
separator, with row styling from
[components/button.html](components/button.html). Shortcuts opens the same
dialog as `?`. A plain browser also shows the return link to the information
site. Storage behaviour belongs to
[privacy-and-storage.md](privacy-and-storage.md).

The start screen shares the top bar without the rail. It contains a hero,
runtime badge and web-only return link, followed by two task-led choice rows for
creating a CV and opening a CV-Maker PDF, stored draft cards when present, and
one plain privacy note. The choice rows stack their actions below the supporting
copy on compact screens. These sections use the ClearCV surfaces owned above.

Each wizard screen header shows the step title and a hairline rule, with one
icon-only Listen control for the step instructions where speech synthesis
exists. Question titles carry no Listen controls. The top bar owns visual and
accessible progress. This section owns shell behaviour and responsive measures.
The ClearCV overview owns visual token values.

---

## 2. Token structure 🎨

Tokens follow a three-level arrangement: **reference → system → component**.
`src/ui/app-styles.css` defines application custom properties in `:root`, and
components consume them through `var()`. `site/design-tokens.css` owns the
shared `--space-*` scale and target sizes. Public-site tokens remain owned by
[public-site.md](public-site.md#editorial-design-).

### Visual roles

The ClearCV overview owns colour, typography, radius, shadow and motion values.
§1 owns workspace measures, and §6 owns contrast evidence.

### Stacking and overlays

Stacking uses named `--z-*` custom properties in `:root`; components never take
a numeric `z-index`. Scrims and dialog tints derive from `--on-surface` through
`color-mix`. Drawer, preview and dialog surfaces stay opaque while their scrims
provide the translucent layer.

### Component state

Neutral hover uses `surface-hover`. Selected and active controls use the primary
roles, including native choice accents and switch fills. Keyboard focus uses a
visible primary outline. Disabled buttons expose their state programmatically as
well as visually.

All native selects compose `src/ui-preact/primitives/select-control.tsx`, whose
wrapper owns the arrow and inline-end space because WebKit otherwise collapses
select padding and minimum height. Date inputs compensate for WebKit’s fixed
native line-box overhead with a dedicated token, not a root-relative spacing
token. Removing internal datetime padding preserves the shared minimum height
and alignment with adjacent text controls as root and control font sizes grow.

---

## 3. Anatomy of a card 🧩

```
                                    ✓           ◄ completion check (only when validly completed)
 Volledige naam                                 ◄ title-large

 Jouw antwoord______________________            ◄ outlined input field
```

- **Surface:** ordinary question cards have no outer border, background or
  padding. The answer control owns its outline. Grouped periods, Quick add and
  the Contact photo keep their composite container borders; non-question cards
  keep the base surfaced card.
- **Check:** Standard cards use Material Symbol `check_circle` in the secondary
  text role, 20 px, top right, with localised visually-hidden status text. It
  appears as soon as the card is valid: text is non-empty, a choice control has
  at least one selection, or a year has four digits within `min`/`max`. Its
  entrance uses the state-motion token owned above.
- **Spacing:** card, question, answer and option gaps consume the shared
  `--space-*` tokens. Group members use the same scale.

## 4. Components 🧱

| Question type    | Component                                                          | Details                                                                                                                                                                                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Short/long text  | **Outlined text field**                                            | Uses the shared input surface, interactive outline, small radius and primary focus ring owned above.                                                                                                                                                                                                    |
| Single choice    | **Radio button**                                                   | The selected dot uses the primary role, the label is clickable, and the choice row uses the shared target size.                                                                                                                                                                                         |
| Year             | **Text field with digit mask**                                     | `<input type="text" inputmode="numeric" maxlength="4">`: four digits, no spinners or scrolling behaviour. Placeholder `JJJJ`. An invalid year shows an error below the field. This applies to graduation and certificate years.                                                                         |
| Free input       | **Textarea**                                                       | Skills use one item per line without a selection list. The placeholder gives at most one example.                                                                                                                                                                                                       |
| Period "from-to" | Month pickers + year fields + **Still working (present) checkbox** | From, Still working and To share one bordered container. Each endpoint has a month `<select>` and a year digit field. `YYYY` alone is allowed. Checked hides and disables To, preserves its draft for revival and records `tot = "heden"`. Native checkbox semantics remain; the switch is visual only. |
| Photo            | **Avatar** + **Outlined button**                                   | Round 64 px preview with a compact summary and labelled choose or hide/show action. The Contact card spans the full grid; other callers keep choose and trash removal controls.                                                                                                                         |
| Primary action   | **Filled button**                                                  | Primary background and on-primary label, with shared hover and focus roles.                                                                                                                                                                                                                             |
| Secondary action | **Outlined button**                                                | Secondary label, interactive outline and neutral hover from the shared roles.                                                                                                                                                                                                                           |
| Progress         | **Progress bar** + **step rail**                                   | The primary fill shows the current step fraction. Rail buttons expose current and completion status; §1 owns their placement.                                                                                                                                                                           |

Hover, selected and focus treatments use shared semantic tokens. Disabled
buttons use reduced opacity and the default cursor. Component rules do not
introduce local colour values.

Default-set textareas may compose Quick add suggestions in the same bordered
container. Suggestions append through the normal answer path, respect
`maxLength` and announce locally. Custom question sets receive no suggestions.

---

## 5. States ✅

| State             | Visual                                      |
| ----------------- | ------------------------------------------- |
| Empty             | No outer question-card box or check         |
| Validly completed | Secondary check, no outer question-card box |
| Error             | Error outline, inner padding and error text |

Resume and shutdown screens retain the surfaced base card: one card, one
question, buttons stacked.

## 6. Accessibility ♿

`tests/clearcv-theme_test.ts` computes WCAG relative-luminance ratios and pins
these minimum levels for the core pairs.

| Pair                                                  | Required ratio |
| ----------------------------------------------------- | -------------- |
| Primary text on white, desk and hover surfaces        | At least 7:1   |
| Secondary text on white and desk surfaces             | At least 7:1   |
| Primary and on-primary, in both directions            | At least 7:1   |
| Primary on primary container                          | At least 4.5:1 |
| Pinned error text/container pairs                     | At least 4.5:1 |
| Interactive outline on white, desk and input surfaces | At least 3:1   |

The proposed `#8E8E93` outline measures 2.99:1 on `#F5F5F7` and 2.55:1 on
`#E3E3E8`, so it fails the 3:1 non-text threshold. The product owner approved
`#7C7C82`, which measures 3.81:1 and 3.24:1 on those surfaces and also passes on
white. The test asserts both sides of this deviation.

- The check is never the only information carrier. Its localised visually-hidden
  status text and the progressbar's numeric step text report status to screen
  readers. The visual progress fill is `aria-hidden`.
- Keyboard navigation follows card order with a visible primary focus outline.
  Step rail entries are ordinary buttons with `aria-current="step"` on the
  active step. Its solid fill and border expose the selected state.
- A skip link jumps focus to the main column. Every step also repeats
  Vorige/Volgende navigation in a footer bar, so a long step never requires a
  Shift+Tab journey back to the top.
- Fly-out panels (step drawer, preview panel) keep Tab inside while open, so
  focus cannot escape to the page behind the scrim.
- Field help keeps a stable id referenced by its control or composite group with
  `aria-describedby`; year fields retain both help and error ids. Conditional
  visibility derives from the current answers at the question card, so separate
  wizard instances cannot hide each other's fields.
- Locale choices expose full and short language names.
- Step and question removal in the editor uses the shared native modal in
  `src/ui-preact/primitives/modal-dialog.tsx`. `showModal()` supplies the top
  layer, Escape dismissal and background inertness. The primitive focuses the
  safe action and wraps Tab at the action edges. Cleanup closes the dialog
  before returning focus to the opener so the browser has released background
  inertness. Chromium can otherwise move focus to `<body>` at those edges.
  Keydowns stay isolated from global shortcuts. The browser baseline is Safari
  15.4+ ([MDN][dialog-support], checked 2026-12-28). Multi-control fields use
  labelled groups, and h1, h2 and h3 headings expose the editor hierarchy.
  Stable editor row keys preserve surviving rows and disclosure state when ids
  change or rows are removed.
- Remove actions for steps, questions and options, plus stored-draft actions,
  include context in their accessible names. Stored draft card titles include
  their list position.
- Ctrl+Alt with an arrow key moves a step, Ctrl+Alt+S saves the draft,
  Ctrl+Alt+E exports the PDF and `?` opens a dialog listing every binding.
  Chords never fire while focus sits in a text field. Scope:
  [keyboard-shortcuts.md](roadmap/done/keyboard-shortcuts.md).
- One icon-only Listen button in the step title row reads the step instructions
  through browser speech synthesis in the resolved question language. It has a
  localised accessible name, renders only where speech synthesis exists and
  picks the closest available voice. Question titles have no Listen buttons,
  automatic focus speech or added Tab stops. Scope:
  [plain-language-and-comprehension.md](roadmap/done/plain-language-and-comprehension.md).
- Step rail entries and question cards carry decorative pictograms. The icons
  are `aria-hidden` and never carry meaning alone; unknown step ids fall back to
  a generic help glyph. Scope:
  [plain-language-and-comprehension.md](roadmap/done/plain-language-and-comprehension.md).
- Interactive targets use the shared 44 px minimum. Structural tests verify DOM
  order and `tabindex`. Real keystrokes and focus movement still require manual
  testing in the running WKWebView app; simulated `KeyboardEvent`s do not move
  native focus (`AGENTS.md`).

## 7. Assets and implementation notes 🗂️

- **Offline mandatory:** the app runs locally and makes no external calls.
  Google CDN links are forbidden, including font stylesheets. Loading Google
  fonts from their CDN sends IP addresses to Google and has already led to a
  complaint in the EU.
- **Icons:** implemented check, add, disclosure and control icons are inline SVG
  paths in the Preact components. No icon-font dependency or network font is
  needed.
- **Brand assets:** `src/ui/favicon.svg` is the vector source and
  `assets/icons/` contains the rendered app icons. [PRODUCT.md](../PRODUCT.md)
  owns the ClearCV brand boundary.
- **Fonts:** the ClearCV overview owns family roles. Self-hosted woff2 files and
  their OFL licence live under `src/ui/fonts/`; Vite bundles them as local
  assets. Public-site font facts remain in
  [public-site.md](public-site.md#editorial-design-).
- `site/design-tokens.css` owns the shared `--space-*` scale and fluid spacing
  roles. `src/ui/app-styles.css` and `site/site.css` consume those tokens.
- `AnswerField` dispatches to small typed field components. Shared primitives in
  `src/ui-preact/primitives/` keep native controls and compose variant classes
  with caller classes, so custom styling does not require a UI library.
- §1 owns the responsive card grid and workspace layout.
- The browser storage control stays quiet in the rail footer. The top bar
  repeats its runtime-aware status. PDF export remains the primary way to keep a
  CV, and on-device saving remains an explicit opt-in. The storage and privacy
  contract lives in [privacy-and-storage.md](privacy-and-storage.md).

---

## 8. PDF template (separate from the wizard) 📄

The PDF template is a separate design and follows
`docs/voorbeeld-aletta-jacobs-cv-nl.jpeg`, not ClearCV. The application system
in this document must not change PDF output:

- **Fonts:** the renderer embeds PDF standard Helvetica regular, bold and
  oblique (`src/pdf/fonts.ts`).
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

**Placement:** on wide screens the preview lives in the right-hand **live
preview rail** beside the main column. §1 owns workspace placement, the default
width and resizing bounds. The rail's left edge carries a drag handle: dragging
it or using the arrow keys resizes the column, and the chosen width persists on
the device. The middle scroll frame and the handle share the rail's left edge,
keeping the scrollbar flush with the indicator at every width. Its header shows
the localised Preview title, a quiet **A4 badge** and the × close control. It
shows the same real PDF render as the export, debounced on each change, with the
previous render staying visible while the next one is generated.

The rail **closes on wide screens too**: the × button collapses the column and
the Preview toggle appears in the top bar to bring it back. On narrower screens
the same toggle opens the rail as a fixed side panel. The panel closes with the
× icon button or Escape. Focus enters the panel only after toggle activation and
returns to the toggle only when it was inside the closing panel, so
availability- or navigation-driven changes never steal focus.

Closing the column or panel clears the current preview and prevents PDF
generation until the preview opens again.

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
- **Confirmation:** "Afronden en gegevens wissen" opens the shared modal dialog
  with supporting text, bottom-right actions, "Annuleren" and "Ja, afronden".
  The warning says that finishing itself saves no PDF, that the data will be
  removed from the computer and that an earlier exported PDF can be reopened for
  further editing. Cancelling or Escape aborts completion; the focus remains in
  the dialog and then returns to the button.

### Finish step layout

The final wizard step (Finish) replaces the standard narrow editor and preview
rail with a dedicated two-column layout (`src/ui-preact/finish-step.tsx`). The
main column shows a header (circle-check icon, "Resume ready" title, Listen
button) above the PDF viewer: a dark chrome toolbar with the derived file name,
page indicator and download button around the same blob-URL `<iframe>` preview.
The right rail carries two cards: **Resume complete** (tinted surface, sections
completed and one-page checks) and **Privacy and clean-up** (Clear details,
gated on a current export, with the shared confirmation dialog). Export status
and failures surface at the top of the rail through the shared `ExportFeedback`
(`src/ui-preact/export-feedback.tsx`), which the preview action bar also uses.
The top bar shows Previous and Save PDF. Below 80 em the rail stacks above the
preview. The rail carries its own `aria-label` to keep landmark roles unique
alongside the step drawer. Screen anatomy follows
[cv_maker_finish_design.html](cv_maker_finish_design.html); button anatomy
follows [components/button.html](components/button.html). Implementation and
regression tests live in `tests/ui-preact-finish-step_test.ts`.

[dialog-support]: https://developer.mozilla.org/docs/Web/API/HTMLDialogElement/showModal#browser_compatibility
