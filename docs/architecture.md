# Architecture - CV-maker

_As-built overview: the layer boundaries, runtime compositions and decisions.
Mechanism detail lives in the owning document - this file links to it. Data
contracts: [data-model.md](data-model.md); browser/PWA distribution:
[pwa-architecture.md](pwa-architecture.md); wizard behaviour:
[design.md](design.md); desktop checks:
[desktop-verification.md](desktop-verification.md); code rules:
[conventions.md](conventions.md)._

Proposed institutional routing and its implementation gaps are recorded in
[institutional-distribution.md](institutional-distribution.md), outside this
as-built overview.

## 1. The big picture 🧭

CV-maker has two runtime compositions around one shared application and domain.
No database, no network application API and no server-side CV processing exists
in either runtime.

### Two runtimes

- **Desktop:** a single Deno program (`main.ts`) with an OS webview as its
  window; desktop logic that touches files lives in the Deno runtime.
- **Browser/PWA:** a static bundle running the same wizard, PDF and storage use
  cases locally, without a backend.

### The desktop binding chain

```mermaid
flowchart TD
    W["webview - WKWebView on macOS, WebView2 on Windows<br>the Preact/Vite bundle on / and /beheer"] --> C["typed desktop bindings"]
    C -- "desktop: win.bind()" --> H
    H["src/bindings.ts<br>one handler set"] --> B["src/transport/bridge.ts<br>decode / encode"]
    B --> F["src/session.ts<br>façade"]
    F --> S["src/store/<br>app data directory"]
    F --> E["src/exporter.ts<br>PDF to a consciously chosen file"]
    F --> Q["src/questions-io.ts<br>questions file"]
    F --> R["src/resume.ts + src/pdf/<br>JSON Resume → PDF"]
```

The separation is deliberate: the webview knows no file paths and the Deno side
knows no DOM. They communicate only through the handler contract in
`src/bindings.ts`.

## 2. The layers 🧱

| Layer             | Files                                                                                                        | Responsibility                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| Entry point       | `main.ts`                                                                                                    | HTTP routing and static bundle serving                    |
| Desktop lifecycle | `src/runtime/desktop/desktop-app.ts`                                                                         | Window, menu, locale, close guard and selftest            |
| Contract          | `src/bindings.ts`, `src/types/bindings.ts`                                                                   | The list of handlers, defined once                        |
| Transport         | `src/transport/`                                                                                             | Calls and binary data across the boundary                 |
| Façade and domain | `src/session.ts`, `src/store/`, `src/exporter.ts`, `src/resume.ts`, `src/questions-io.ts`, `src/validate.ts` | Storage, mapping, export, question management             |
| Application       | `src/application/`                                                                                           | Pure draft, validation, session and PDF use cases         |
| PDF               | `src/pdf.ts`, `src/pdf/`                                                                                     | Rendering the template with `pdf-lib`                     |
| Wizard UI         | `src/ui-preact/`, `web/`                                                                                     | The production wizard: Preact/TSX, built with Vite        |
| Editor UI         | `src/ui-preact/editor-*`                                                                                     | The production question editor in the same Preact bundle  |
| Cross-cutting     | `src/constants/`, `src/types/`, `src/guards.ts`, `src/question-type.ts`                                      | A single source of truth for values, types and predicates |

### 2.1 Entry point - `main.ts`

`main.ts` first determines whether a `BrowserWindow` constructor is available
(`src/desktop.ts`). On desktop it starts the HTTP server and delegates the
window, bindings, menu, close confirmation and selftest to `createDesktopApp()`
in `src/runtime/desktop/desktop-app.ts`. The composition receives the actual
bound TCP port, so native navigation targets the server that is really
listening. Without a window constructor it remains browser development mode.

`Deno.serve(handle)` serves the built UI in both cases. The router tries the
Preact pages `/` and `/beheer`, then immutable bundle assets below `/assets/`,
then 404. Both pages receive the same built `index.html` from the Vite bundle in
`dist/web/`, resolved through `src/app-assets.ts` against `import.meta.url`, so
the same code path serves real files in development and embedded files in the
packaged app; without a built bundle they answer 503. Retired routes (the probe,
the legacy editor, the development `POST /api` transport) answer 404. The server
contains no business logic: every desktop action goes through a native binding.
`Deno.serve` reads `DENO_SERVE_ADDRESS` strictly as `tcp:host:port`.

Desktop-specific cases live in `desktop-app.ts`, outside the HTTP router:

- `closeApp` closes the window and toggles `allowClose` so the `close` listener
  does not ask for confirmation again.
- `setUiLocale` validates and records the active webview locale, then rebuilds
  the application menu in that language. Invalid input rejects with a coded
  `invalid-ui-locale` error.
- The close prompt first tries `window.cvShutdown()` in the webview (the in-app
  screen); a missing or unsuccessful hook, or an execution failure, falls back
  to `confirm()`.

`deno task dev` starts `scripts/dev-desktop.ts`. On macOS,
`scripts/laufey-dev-backend.ts` creates a project-specific copy of Deno's
webview host in `.laufey-dev/` (bundle `CV-Maker.app`, executable `CV-Maker`,
bundle ID `com.simplecv.cv-maker`). The required `laufey_webview.app` path is a
relative symlink to it and the thin launcher uses `pwd -P`, so the executable
starts through the physical bundle path - otherwise macOS registers the app
under the alias path and the file display name stays `laufey_webview`.
`LAUFEY_DEV_DIR` is an internal Deno mechanism: recheck it on Deno upgrades.
Outside macOS the script starts `deno desktop --hmr` unchanged.
`APP_BUNDLE_FILE` is derived from `APP_NAME`. The identity checks that assess
this: [desktop-verification.md](desktop-verification.md).

### 2.2 One contract, two transports

`createHandlers()` in `src/bindings.ts` gathers the handlers under the same
names as the bindings:

| Handler                                                 | Purpose                                                  |
| ------------------------------------------------------- | -------------------------------------------------------- |
| `loadState`                                             | Load questions, draft and app version at startup         |
| `saveConcept` / `clearConcept`                          | Save the draft atomically; clear the draft and its photo |
| `renderPdf`                                             | PDF bytes for the preview (`renderSession`)              |
| `exportSession` / `finishSession`                       | Native-save export; legacy combined finish binding       |
| `savePhoto` / `loadPhoto` / `deletePhoto`               | Manage the photo in the app data directory               |
| `saveQuestions` / `exportQuestions` / `importQuestions` | Question management with `qid` reuse                     |

`registerBindings()` applies `bridgeHandler` from `src/transport/bridge.ts` to
each handler: it decodes arguments and encodes the result. The production wizard
uses `exportSession` plus `clearConcept` as separate ports; the combined
`finishSession` remains only as a legacy compatibility handler. The browser
composition does not use these desktop handlers at all - it runs the same
application use cases locally.

#### Binary data

Byte envelopes and reserved-key escaping are owned by
[pwa-contracts.md](pwa-contracts.md) §10. `src/transport/encoding.ts` keeps byte
arrays and user objects distinct across the JSON bridge; `src/binary.ts` copies
bytes into ordinary `ArrayBuffer` or `Blob` values at browser, HTTP and digest
boundaries.

### 2.3 Façade and domain

`src/session.ts` is a thin façade: it re-exports functions from `src/store/`,
`src/application/`, `src/exporter.ts` and `src/questions-io.ts`, and adds
`loadState()`. Handlers import only from this façade and do not know where
storage actually resides.

- **`src/store/concept.ts`** reads/writes the draft file; clearing also removes
  the associated photo.
- **`src/store/photos.ts`** and **`src/media.ts`** manage photos in the app data
  directory (MIME type, extension, file name).
- **`src/store/questions.ts`** stores the questions file; the default set (seven
  steps) is in `src/questions.ts`.
- **`src/storage.ts`** is the layer for atomic writes (temporary file + rename),
  reads and unique paths.
- **`src/application/render-concept-pdf.ts`** is the pure render use case: maps
  a draft and question set to JSON Resume and renders bytes without touching a
  store or filesystem. Photo answers first become a portable `cv-photo:<file>`
  reference via `src/photo-reference.ts`; resolving that reference is injected
  per runtime.
- **`src/application/draft-operations.ts`** holds the immutable draft operations
  (create, answer, remove, timestamp, last step).
  **`src/application/answer-validation.ts`** holds the pure completion and
  year-input validation. **`src/application/session-controller.ts`** is the
  framework-independent controller publishing frozen snapshots with `revision`,
  `questions`, `concept`, `stepIndex`, `locale` and `questionLocale`.
- **`src/application/resolve-questions.ts`** resolves a stored `QuestionSet`
  into the active locale; option `value`s stay canonical stored tokens, so
  answers and PDF predicates never depend on the display language.
  **`src/locales/`** holds the `UiStrings`/`PdfStrings` dictionaries (`nl-NL`,
  `en-GB`); **`src/application/question-locales.ts`** reports per-locale
  completeness for the editor.
- **Errors are coded.** `src/coded-error.ts` (`UI_ERROR` in
  `src/constants/errors.ts`) and `src/validation-error.ts` carry codes and
  structural `path`/`params`; the UI boundary resolves them to dictionary text.
- **`src/application/export-concept-pdf.ts`** exports through the
  `PdfExportPort` destination port; `null` means the user cancelled.
  **`src/runtime/desktop/pdf-export.ts`** and **`save-dialog.ts`** implement it
  with the native chooser (macOS `osascript`, Windows `SaveFileDialog`) and
  write only the consciously chosen path - no fallback writes elsewhere.
  **`src/runtime/desktop/photo-reference.ts`** resolves the portable photo
  reference to a platform `file:` URI.
- **`src/exporter.ts`** is the desktop adapter: `renderSession()` and
  `exportSessionWithSaveDialog()` delegate to the pure use cases;
  `finishSessionWithSaveDialog()` clears the draft only after a successful
  chosen write.
- **`src/application/decode-cv-pdf.ts`** decodes embedded draft data and photo
  bytes without writing anything.
- **`src/application/question-compatibility.ts`** classifies the question-set
  reference embedded in an imported PDF: matching opens silently, a different
  version opens with a notice, an unknown set requires the explicit
  import-conflict choice; adoption retains all answers by `qid`.
- **`src/cv-import.ts`** persists a decoded PDF: saves the photo via the
  `PhotoStore` port and restores the photo answer. Oversized PDFs and photos and
  deviating `kind`/`schemaVersion` reject with coded errors.
- **`src/types/storage.ts`** describes the narrow `ConceptStore`, `PhotoStore`,
  `PdfWriter` and `PdfExportPort` ports; `src/store/` and `src/runtime/desktop/`
  implement them structurally.
- **`src/questions-io.ts`** handles questions-file import/export with `qid`
  reuse; **`src/validate.ts`** validates both questions file and draft.

Paths and environment are centralised in `src/paths.ts`, `src/platform.ts`,
`src/env.ts`, `src/naming.ts` and `src/version.ts`. `src/clock.ts` implements
the small clock port from `src/types/clock.ts`; PDF envelopes, imports and file
names accept that clock for deterministic tests.

### 2.4 PDF rendering

`src/pdf.ts` is only the entry point; the template lives in `src/pdf/`, one file
per responsibility:

| File                                               | Responsibility                                    |
| -------------------------------------------------- | ------------------------------------------------- |
| `templates/`                                       | Variant registry: theme and renderer per template |
| `*-specs.ts`, `layout.ts`                          | Draw specs and geometry as functions of the theme |
| `draw.ts`, `text-draw.ts`                          | The only modules that issue pdf-lib draw calls    |
| `header.ts`, `section.ts`                          | Compose specs into page chrome and sections       |
| `leftColumn.ts`, `rightColumn.ts`                  | Sidebar content and main-column content           |
| `text.ts`, `text-wrap.ts`                          | Text values, dates and line wrapping              |
| `photo.ts`, `fonts.ts`, `pagination.ts`, `data.ts` | Photo, fonts, page breaks, embedded attachments   |

Preview and export use the same `renderSession()` and therefore the same
`pdf-lib` code; there is no second, simplified preview renderer.

**Editable PDF.** `src/pdf/data.ts` embeds the draft and, when visible, the
photo (`cv-data.json` in a `CvExport` envelope, `cv-foto.<ext>` with raw bytes),
so an exported PDF can be reopened for editing. Reading them back traverses the
`Names`/`EmbeddedFiles` tree itself because pdf-lib has no public API; deviating
structures produce coded errors resolved at the UI boundary. Envelope shape,
photo visibility and `qid` rules: [data-model.md](data-model.md).

### 2.5 The question editor - Preact management UI

`/beheer` is part of the same Preact/Vite bundle as the wizard.
`wizard-main.tsx` chooses `EditorApp` by pathname. `EditorApp` uses a small
runtime-neutral controller (`src/application/question-editor-controller.ts`) and
a desktop-only port (`src/runtime/desktop/bindings-question-editor-port.ts`) for
loading, saving, exporting and importing the questions file. Saving increments
`version` and stamps `updatedAt` in the application layer, not in a DOM event
handler.

Editor components are small and recursive: `editor-step.tsx` renders a step,
`editor-question.tsx` one question plus type-specific metadata,
`editor-fields.tsx` the compact labelled inputs. Group questions render children
through the same component - one code path for nested groups. UI strings come
from the active `UiStrings` dictionary; `src/constants/editor.ts` only keeps
technical DOM constants. Contracts live in `src/types/editor.ts` and
`src/types/ui/editor.ts`.

In a plain browser there are deliberately no question-file bindings; `/beheer`
shows the honest unavailable state in the active locale and links back to the
wizard - never a server API fallback. On desktop the application menu navigates
the same window between `/` and `/beheer`, so wizard and editor never share a
mounted application state.

**WKWebView peculiarity.** Without the system setting “Toetsenbordnavigatie”,
WebKit skips buttons, radio buttons, checkboxes and `summary` when tabbing. The
typed Preact primitives in `src/ui-preact/primitives/` therefore carry the
platform tabindex facts, pinned structurally in component tests rather than with
simulated key presses.

### 2.6 The wizard - Preact production UI

`src/ui-preact/` is the production wizard. `wizard-main.tsx` mounts `WizardApp`
into `<main id="app">` of the built `index.html` on `/` (titled **CV-Maker**,
embedding `styles.css` and the shared `site/design-tokens.css` through the Vite
build). `wizard-main.tsx` detects the runtime once and injects an
`AppSessionFactory`; incomplete desktop capabilities show the boot error rather
than falling back to browser ports. `WizardApp` composes focused boot,
lifecycle, PWA, shutdown, import and action hooks; `wizard-app-router.tsx` owns
screen routing. `app-session.ts` owns the controller and save-port composition.
`wizard-services.ts` selects explicit browser or desktop adapters. The selected
photo port is wrapped by `createTranscodedPhotoPort`, which re-encodes large
images to bounded JPEGs without rejecting a valid photo. Components do not know
which runtime implements the ports; PDF import, preview and export load through
dynamic `import()` so `pdf-lib` stays out of the entry chunk.

Landmarks inside `src/ui-preact/`:

| File                                                                 | Owns                                                                 |
| -------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `wizard-app.tsx`, `wizard-app-router.tsx`, focused `use-*.ts` hooks  | composition root, named screen routes and state ownership            |
| `wizard.tsx`, `wizard-shell`, `wizard-chrome.tsx`, `wizard-step.tsx` | step rendering, app frame, step rail and step content                |
| `app-topbar.tsx`, `screen-shell.tsx`                                 | topbar; the same brand-only shell on start/done/shutdown/editor      |
| `live-preview-*`                                                     | the preview rail, its render/object-URL cycle and status transitions |
| `storage-control.tsx`                                                | quiet storage footnote in the sidebar footer                         |
| `fields/` with `AnswerField` dispatch                                | one typed field per `QUESTION_TYPE`, pinned in the conventions test  |
| `dom-events.ts`                                                      | every DOM event adapter; `.tsx` never touches `currentTarget`        |
| `confirm-dialog.tsx`, `focus-trap.ts`, `use-focus-follow.ts`         | modal feedback; `inert` isolation, Tab trap and focus-follow         |
| `locale-context.ts`                                                  | `useStrings()`; UI text always from `UiStrings`, never inline        |

Prop types live in `src/types/ui/`; presence fallbacks go through the `or*`
helpers in `src/guards.ts`; presentation decisions are module-level pure
functions. `UiLocaleProvider` picks the locale ephemerally (`?lang=` →
`navigator.languages` → `navigator.language` → `nl-NL`), syncs
`document.documentElement.lang`, feeds `session.controller.setLocale()` and
drives the topbar language switcher plus a fallback notice when the question set
lacks the active locale. Desktop native chrome follows that locale; menu
navigation pins `?lang=` on the target URL so a menu change does not reset the
webview locale. Preview rendering depends on the concept and render services,
not on the dictionary object, so a language switch does not regenerate an
unchanged PDF. Forward navigation stays allowed with an incomplete required
answer; the step is marked validated and shows the missing fields on return.

`src/application/save-coordinator.ts` coalesces controller revisions into one
debounced write (400 ms) through the injected `ConceptSavePort`, writes
immediately on an accepted step change and flushes pending saves on
`beforeunload` via `registerLifecycleFlush`. With IndexedDB available the
browser composition adds the draft store and storage coordinator behind the same
`ConceptSavePort`; browser storage writes the supplied concept rather than
re-reading the controller.

Shell layout, breakpoints, drawer and preview-rail behaviour:
[design.md](design.md) §1 and §9. Browser storage consent, single-writer tab
lock and update flow: [privacy-and-storage.md](privacy-and-storage.md),
[pwa-contracts.md](pwa-contracts.md) and
[pwa-architecture.md](pwa-architecture.md), which also owns the isolated `web/`
npm toolchain and service-worker policy.

### 2.7 Packaged wizard assets

`deno task build` first runs the Vite build and then compiles with
`--include dist/web`. The dev launcher `scripts/desktop-launch.ts` passes the
same include, because `deno task dev` also compiles `main.ts` into a dylib in
the compile cache: without the embedded bundle the relative resolution would
point into that cache and `/` would answer 503. `deno desktop` embeds the
directory in the compiled binary like `deno
compile`: files land in an embedded
virtual filesystem preserving the repo-relative layout. In the running binary
`import.meta.url` points into that virtual filesystem and `Deno.readTextFile`
resolves those URLs transparently. Because `main.ts`, `src/` and `dist/web/`
share the project root, `new URL("../dist/web/", import.meta.url)` resolves
identically in development and packaged; the process working directory plays no
role. Hashed assets below `assets/` are served as immutable; the HTML stays
`no-store`. The embedded copy is frozen at compile time, so a wizard rebuild
during a running dev session only applies after restart.
`src/ui/app-styles.css`, `site/design-tokens.css` and `src/ui/favicon.svg` are
Vite inputs and need no separate runtime include.

The packaged proof `deno task wizard:packaged` and the runtime facts that
harnesses need (own listen port, `executeJs` wrapper, `--hmr` output) live in
[desktop-verification.md](desktop-verification.md).

### 2.8 Public information site and Pages artifact

The public information site is separate static content under `site/`: one HTML
template, seven page fragments per locale under `site/pages/<locale>/`, one
stylesheet, self-hosted Plus Jakarta Sans/Inter woff2 files under `site/fonts/`
and local images under `site/assets/` (all copied into the artefact by the
build). Routes live in `src/constants/public-site.ts`; navigation, metadata and
footer copy live in `src/locales/site-*.ts`; `src/public-site.ts` derives
relative links and locale-aware app launch/return URLs. British English uses
`/`, Dutch uses `/nl/`, and every page carries `lang`, `hreflang` alternates and
visible language navigation. `deno task site:build` renders real HTML files into
`dist/site` without JavaScript, forms, cookies, analytics, external fonts or
third-party requests. The pages state privacy and release boundaries rather than
repeating unverified marketing claims. Workflows validate the Pages artefact and
assemble desktop release candidates; deployment and release publication remain
protected environment actions.

`deno task pages:build` combines that site with the PWA build into `dist/pages`:
information at `/`, the application under `/app/`, plus `SHA256SUMS.txt` and an
exact file manifest. `deno task pages:check` verifies the file set, checksums,
links and locale alternates and serves the artifact from both `/` and
`/cv-maker/`; `site:serve` and `pages:serve` rebuild it locally for design
review. This is local artifact evidence only; real Pages headers, DNS,
deployment and installation evidence remain external release checks.

## 3. The main flows 🔀

**Start-up.** On desktop the wizard boots through the start port (`loadState`):
the façade reads the questions file and the draft. In a browser with IndexedDB
the storage coordinator instead lists stored draft summaries. The start screen
offers: new CV, open a previously exported PDF, or resume/delete an individual
stored draft. Starting a new browser draft does not delete other remembered
drafts. A legacy desktop draft without answers is cleared during boot.

**Opening an existing CV.** The start screen offers a PDF file picker. The bytes
go through `importPdfDraft` (`src/application/pdf-import.ts`): the pure decoder
reads the attachments, the photo goes back into the photo store through the
photo port and the `basics.photo` answer points to that file again. The
controller adopts the draft and one immediate save attempt follows (persistent
on desktop, a successful no-op while the browser draft is temporary); the wizard
opens at the most recently visited step.

**Filling in and autosave.** Every field reports its answer intent to the
session controller, which owns the immutable draft by `qid`. Save ordering lives
in `src/application/save-coordinator.ts` (§2.6): revisions coalesce into one
debounced write, an accepted step change writes immediately and a queued
follow-up write covers revisions arriving during an in-flight save.

**Leaving the wizard.** Every step offers _Opnieuw_ to return to the start
screen. On desktop, or in a browser after remembered storage is established, the
autosaved draft makes the exit silent and resumable. In a memory-only session a
confirmation dialog warns that data is not kept and offers _Opslaan_ to export
the PDF from within the dialog; the unload guard still warns when unremembered
answers would be lost. In a plain browser the sidebar foot links back to the
information site (`../`); on desktop the window itself is the app boundary.

**Preview and export.** The final wizard step renders the preview through the
render port (`renderPdf` on desktop, the same pure use case locally in a plain
browser) and displays the bytes as a blob URL in an iframe, owned and revoked by
the creating effect. Export (`Opslaan als PDF`) goes through the export port
(native save-dialog binding on desktop, save picker or blob download in a plain
browser) and never clears anything. Finishing is separate: enabled only after a
current successful export, asks for explicit confirmation and only then clears
draft and photo. File name and customer choices: `README.md`.

**Question management.** On desktop `/beheer` reads and writes the questions
file via `saveQuestions`, and exports/imports via `exportQuestions` /
`importQuestions`. In a plain browser the same editor shell deliberately shows
its unavailable state because those file bindings do not exist. The `qid` reuse
rules on import are in [data-model.md](data-model.md).

**Closing.** The window listener in `src/runtime/desktop/desktop-app.ts` blocks
`close` and calls `window.cvShutdown()`. The shutdown screen offers
wipe-and-close, save-and-close and back-to-the-wizard actions in the active
locale; the first two save first and then call `closeApp` with `clear` true and
false respectively. When the webview hook is missing or unsuccessful, or
execution fails, the app falls back to a localised `confirm()` question.

## 4. Where the data lives 💾

| What                  | Where                                                                                                  | Lifetime                     |
| --------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------- |
| Desktop draft         | app data directory: `~/Library/Application Support/CV-maker/` (macOS), `%APPDATA%\CV-maker\` (Windows) | Until completion or clearing |
| Desktop photos        | app data directory (copied when selected)                                                              | Until completion or clearing |
| Browser drafts/photos | memory only by default; after explicit opt-in, IndexedDB database `cv-maker-storage`                   | Until withdrawal or clearing |
| Questions file        | desktop app data directory (`cv-vragen.json`); default set built in                                    | Until the editor changes it  |
| PDF export            | native save dialog on desktop; save picker or browser download in the browser                          | Remains outside app control  |

`CV_MAKER_DATA_DIR` overrides app-data paths in tests. `CV_MAKER_EXPORT_DIR`
still applies to question-file exports and test export destinations, not to the
production CV save dialog. Desktop writing is atomic, so a crash does not
produce half a draft. Browser writes use one IndexedDB transaction across the
draft and photo object stores.

## 5. File map 🗂️

Directories and landmark files; the layer table above names the rest.

```
main.ts              entry point: HTTP router and static bundle serving
deno.json            tasks, app metadata, permissions, imports
schema.json          JSON Resume schema
src/application/     pure draft, validation, session and PDF use cases
src/store/           storage per domain: concept, photos, questions
src/runtime/         desktop and browser adapters behind the ports
src/transport/       bridge and encoding for desktop bindings
src/pdf/             PDF template, one file per drawing element
src/ui-preact/       production wizard and question editor (Preact/TSX)
src/constants/       values you compare (single source)
src/types/           all standalone type definitions per domain
src/locales/         ui-*/pdf-*/site-* string dictionaries per locale
src/ui/              shared stylesheet, self-hosted fonts, favicon
scripts/             desktop dev/checks, site/Pages/PWA checks, packaging
tests/               deno tests, source scanner, Preact and webview harnesses
web/                 isolated pinned npm/Vite toolchain and lockfile
site/                public-site sources and shared design tokens
assets/icons/        generated app icons for macOS and Windows
docs/                this set of documents
```

## 6. Conventions and enforcement ✅

`tests/conventions_test.ts` and the scanner in `tests/source-scan.ts` enforce
the code conventions mechanically: types in `src/types/`, compared strings in
`src/constants/` with predicate classification, no comments, no bare emptiness
checks or fallbacks, CSS tokens only and a short allowlist of language-fact
literals. The same scan budgets the documents in `docs/` plus `README.md` and
`AGENTS.md`, so overviews stay readable. `tests/boundary-scan_test.ts` guards
the import boundaries: `src/application/` stays free of UI, filesystem, env and
runtime modules, and the `.tsx` presentation layer imports only `preact` and
project modules. Component tests run on the patched deno-dom harness in
`tests/preact-harness.ts`; layout, real focus and the caret remain manual
evidence. deno-dom propagates a bubbling event only when the dispatch target has
its own listener, so `keydownIn` registers a noop listener before dispatching.
Full rules: [conventions.md](conventions.md) and [AGENTS.md](../AGENTS.md).

## 7. Verification 🧪

Tasks and working method: `README.md`. Automation boundary: tests cover the pure
logic (mapping, validation, storage, transport, PDF layout) and the conventions;
PDF visual quality and real key presses are assessed manually. `CV_SELFTEST=1`
is a static import, so `deno desktop` includes the smoke test in the compiled
runtime.

Desktop identity checks (`desktop:check`, `desktop:doctor`), the packaged wizard
proof (`wizard:packaged`) and their exit codes:
[desktop-verification.md](desktop-verification.md).

## References 📖

| Document                                           | Contents                                                   |
| -------------------------------------------------- | ---------------------------------------------------------- |
| [data-model.md](data-model.md)                     | Questions file, draft, `qid` rules, mapping to JSON Resume |
| [pwa-architecture.md](pwa-architecture.md)         | Browser/desktop runtime composition and static artefact    |
| [privacy-and-storage.md](privacy-and-storage.md)   | Privacy promises and storage state machine                 |
| [pwa-contracts.md](pwa-contracts.md)               | Session, storage and runtime contracts                     |
| [pwa-verification.md](pwa-verification.md)         | Evidence and open external verification                    |
| [design.md](design.md)                             | Design and styling                                         |
| [desktop-verification.md](desktop-verification.md) | Desktop identity checks, smoke test and packaged proof     |
| [conventions.md](conventions.md)                   | Code conventions and enforcement                           |
| `README.md`                                        | Quick start, tasks, status                                 |
| `schema.json`                                      | JSON Resume schema                                         |
