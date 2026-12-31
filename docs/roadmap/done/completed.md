# Completed roadmap items

Overview of finished work only; each item links to the document that owns the
detail.

## Pilot

| Step | Content                             | Status                                                            |
| ---- | ----------------------------------- | ----------------------------------------------------------------- |
| 1    | Window + UI↔backend coupling        | ✅ built                                                          |
| 2    | Draft storage + recovery            | ✅ built                                                          |
| 3    | PDF export with two-column template | ✅ built                                                          |
| 4    | Question editor                     | ✅ built                                                          |
| 5    | Wizard design + accessibility       | ✅ built                                                          |
| 6    | Cross-compile + distribution        | ⏳ partly - builds cross-compile, not yet tested on real machines |
| 7    | PoC demonstration                   | ✅ carried out; PoC approved                                      |

## Repository implementation

The same Preact wizard runs as a static browser/PWA and in the desktop app; the
question editor ships in the same bundle (desktop-only file bindings). Browser
drafts are temporary by default, remembering is explicit opt-in via IndexedDB,
tab ownership uses Web Locks plus BroadcastChannel, PDF import/export works
locally, and the service worker, manifest and combined public-site/application
artefact are built and locally validated.

- **Static PWA** - built and validated at root and `/cv-maker/`. See
  [pwa-architecture.md](../../pwa-architecture.md).
- **Desktop continues** - macOS/Windows packaging, checksums, metadata and
  protected release workflows exist. See
  [distribution.md](../../distribution.md).
- **Public information site** - bilingual Dutch/English content under `site/`,
  assembled into `dist/pages`. See [public-site.md](../../public-site.md).
- **MIT licence** present; publication and release review remain owner actions.
- **Privacy-first storage** - temporary by default, opt-in remembering per
  draft, withdrawal deletes the stored copy first, storage-aware PWA updates.
  See [privacy-and-storage.md](../../privacy-and-storage.md),
  [pwa-contracts.md](../../pwa-contracts.md),
  [pwa-verification.md](../../pwa-verification.md).

Open items are owner-only/external evidence, not unfinished implementation: real
Pages deployment and custom origin, the real-device install/update matrix,
Windows/WebView2 hardware verification, signing/notarisation, actual GitHub
Releases, the manual native UX pass (Cmd+Tab, menu, close) and the template
visual check in the running desktop app. See
[external evidence matrix](../../pwa-verification.md#external-release-evidence-matrix---open).

## Built features

- **Localisation** - the app, PDF, editor and public site ship `nl-NL` and
  `en-GB`; `qid`s stay language-independent. See
  [localisation.md](../../localisation.md).
- **Load a previously created CV** - every exported PDF carries the draft as
  embedded attachments (`cv-data.json` plus the photo); "Bestaande CV openen"
  restores answers and photo as a draft with question-set compatibility checks.
  See [data-model.md](../../data-model.md).
- **Multiple PDF templates** - nine variants share one renderer through a theme
  registry: four colour families in a left or right sidebar, plus a light
  minimal design. The client picks a variant on a template page from the sidebar
  footer and the id travels inside the draft and exported PDF. See
  [design.md](../../design.md) §8 and
  [multiple-templates.md](multiple-templates.md).
- **Keyboard shortcuts** - Ctrl+Alt chords move between steps, save the draft
  and export the PDF; `?` opens a dialog listing every binding. Chords never
  fire while focus sits in a text field. See [design.md](../../design.md) §6 and
  [keyboard-shortcuts.md](keyboard-shortcuts.md).
- **Automated accessibility evidence** - `axe-core` runs in `deno task verify`
  against the rendered wizard, editor, dialogs, start and done screens and the
  template page through `tests/axe-check.ts`; layout-dependent rules report
  incomplete rather than passing silently. See
  [accessibility evidence](../../pwa-verification.md#accessibility-evidence) and
  [automated-accessibility-evidence.md](automated-accessibility-evidence.md).
- **Plain language and comprehension support** - every user-facing string is
  scored against per-locale readability budgets (`deno task text:check`,
  enforced in `verify`); step intros and question cards offer a listen button
  through `speechSynthesis`, and the step rail and question cards carry
  decorative pictograms. These proxies reduce the reading burden without proving
  comprehension. See
  [plain-language-and-comprehension.md](plain-language-and-comprehension.md).
