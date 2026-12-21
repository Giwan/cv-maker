# Architecture - CV-maker

_As-built overview, updated with every change. Data contracts:
[data-model.md](data-model.md); browser/PWA distribution:
[pwa-architecture.md](pwa-architecture.md); code rules:
[conventions.md](conventions.md)._

Proposed institutional routing and its implementation gaps are recorded in
[institutional-distribution.md](institutional-distribution.md), outside this
as-built overview.

## 1. The big picture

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

## 2. The layers

| Layer             | Files                                                                                                        | Responsibility                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| Entry point       | `main.ts`                                                                                                    | Window, menu, router, server, shutdown policy             |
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
(`src/desktop.ts`). If so, it is a desktop build: the window is constructed,
handlers registered, menu and close confirmation installed, and `CV_SELFTEST=1`
pins the wizard to `nl-NL` and attempts the smoke test (§7). If not, browser
development mode.

`Deno.serve(handle)` serves the built UI in both cases. The router tries the
Preact pages `/` and `/beheer`, then immutable bundle assets below `/assets/`,
then 404. The 404 and 503 fallback bodies use the request's `lang` parameter.
Both pages receive the same built `index.html` from the Vite bundle in
`dist/web/`, read through `src/app-assets.ts` resolved against
`import.meta.url`, so the same code path serves real files in development and
embedded files in the packaged app. Without a built bundle those pages answer
503 with the instruction to run `deno task build:web`; `dev` and `dev:web` run
that build first. The probe route, legacy editor routes and the development
`POST /api` transport are retired and answer 404. The server contains no
business logic: every desktop action goes through a native binding. `Deno.serve`
reads `DENO_SERVE_ADDRESS` as `tcp:host:port` (e.g. `tcp:127.0.0.1:8765`);
`host:port`, `http://` and `tcp://` are rejected.

Two special cases live in `main.ts` rather than in the handler set:

- `closeApp` closes the window and toggles `allowClose` so the `close` listener
  does not ask for confirmation again.
- `setUiLocale` validates and records the active webview locale, then rebuilds
  the application menu in that language. Invalid input rejects with a coded
  `invalid-ui-locale` error.
- The close prompt first tries `window.cvShutdown()` in the webview (the in-app
  screen); only on failure does it fall back to `confirm()`.

`deno task dev` starts `scripts/dev-desktop.ts`. On macOS,
`scripts/laufey-dev-backend.ts` creates a project-specific copy of Deno's
webview host in `.laufey-dev/`. The bundle directory is `CV-Maker.app`, the
executable `CV-Maker`, the bundle ID `com.simplecv.cv-maker`; the required
`laufey_webview.app` path is a relative symlink to `CV-Maker.app`. The thin
launcher `laufey_webview` uses `pwd -P`, so the executable starts through the
physical bundle path. Without that step macOS registers the app under the alias
path and the file display name stays `laufey_webview`, even when
`NSRunningApplication.localizedName` already reports `CV-Maker`. Therefore,
besides the process name, check `bundleURL` and the file display name; Cmd+Tab
itself is assessed manually. Regression tests: `tests/desktop-branding_test.ts`.

`LAUFEY_DEV_DIR` is an internal Deno mechanism, not a stable public API. Recheck
this integration on Deno upgrades. Outside macOS the script starts
`deno desktop --hmr` unchanged. `scripts/desktop-launch.ts` shares the HMR
arguments with the isolated desktop check. `APP_BUNDLE_FILE` is derived from
`APP_NAME`; tests compare name, identifier and output paths with `deno.json`.
The existing app data directory `CV-maker` is unchanged.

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
each handler: it decodes arguments and encodes the result. `exportQuestions`
receives the active UI locale, so the exported questions file uses that locale's
dictionary base name. The production wizard uses `exportSession` plus
`clearConcept` as separate ports; the combined `finishSession` remains as a
legacy compatibility handler but is not the production finish flow. The
production browser composition does not use these desktop handlers - it runs the
same application use cases locally. The development-only `POST /api` transport
is removed with the legacy editor.

#### Binary data

The bridge transports JSON and cannot pass a `Uint8Array`. Both transports wrap
bytes as `{ __bytes: "<base64>" }` (`__bytes` in `src/constants/transport.ts`):

- webview adapter: `encodeValue()` before the call, `decodeValue()` on the
  result through the typed binding ports;
- Deno: `decodeValue()` on arguments, `encodeValue()` on the result
  (`src/transport/encoding.ts`).

Photo bytes for the preview and PDF bytes for the export therefore survive the
JSON bridge. `src/binary.ts` copies byte arrays into ordinary `ArrayBuffer` or
`Blob` values at the browser, HTTP and digest boundaries, so those boundaries do
not need type casts or shared mutable buffers.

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
  into the active locale: text fields become strings and options become
  `{ value, label }` pairs whose `value` is always the canonical stored token,
  so answers and PDF predicates never depend on the display language.
  **`src/locales.ts`** + **`src/locales/`** hold the `UiStrings`/`PdfStrings`
  dictionaries per supported locale (`nl-NL`, `en-GB`);
  **`src/application/question-locales.ts`** scaffolds and reports per-locale
  completeness for the editor. User-facing failures are coded
  (`src/coded-error.ts`, `UI_ERROR` in `src/constants/errors.ts`) and resolved
  to dictionary text at the UI boundary. Validation failures carry structural
  `path`, `code` and `params` data through `src/validation-error.ts` rather than
  pre-translated sentences.
- **`src/application/export-concept-pdf.ts`** renders and exports through the
  `PdfExportPort` destination port (bytes, page count, suggested base name;
  `null` = user cancelled).
- **`src/runtime/desktop/pdf-export.ts`** is the desktop destination adapter:
  timestamps the suggested name, asks the injected target chooser and writes
  only the consciously chosen path; `null` is a neutral cancellation.
  **`src/runtime/desktop/save-dialog.ts`** supplies the native chooser: macOS
  `osascript` with OS Downloads; Windows PowerShell `SaveFileDialog` with
  Downloads as initial directory. Prompts and file-type labels follow the export
  locale. No fallback silently writes elsewhere.
  **`src/runtime/desktop/photo-reference.ts`** resolves the portable photo
  reference to the app-data path and platform-specific `file:` URI.
- **`src/exporter.ts`** is the desktop adapter: `renderSession()` loads the
  question set and photo and delegates to `renderConceptPdf()` with the desktop
  photo-reference adapter; `exportSessionWithSaveDialog()` delegates to
  `exportConceptPdf()` with the native chooser; cancellation returns `null` and
  writes nothing; `finishSessionWithSaveDialog()` clears the draft only after a
  successful chosen write.
- **`src/application/decode-cv-pdf.ts`** decodes embedded draft data and photo
  bytes without writing anything.
- **`src/application/question-compatibility.ts`** classifies the question-set
  reference embedded in an imported PDF: matching sets open silently, a
  different version of the same set opens with an informative notice, an unknown
  set requires the explicit import-conflict choice before adoption. Adoption
  moves the draft reference to the active set while retaining all answers by
  `qid`; photo bytes persist only after that choice.
- **`src/cv-import.ts`** is the persistence adapter for a decoded PDF:
  `importCvPdf()` saves the photo again via the `PhotoStore` port and restores
  the photo answer. PDFs over `MAX_PDF_BYTES` (20 MB) and photos over
  `MAX_PHOTO_BYTES` are rejected with coded errors; a deviating `kind` or
  `schemaVersion` in the attachment gets its own code. The UI boundary resolves
  those codes in the active locale.
- **`src/types/storage.ts`** describes the narrow `ConceptStore`, `PhotoStore`,
  `PdfWriter` and `PdfExportPort` ports; `src/store/concept.ts`,
  `src/store/photos.ts` and `src/runtime/desktop/pdf-export.ts` implement them
  structurally for the desktop filesystem.
- **`src/questions-io.ts`** handles questions-file import/export with `qid`
  reuse; **`src/validate.ts`** validates both questions file and draft.

Paths and environment are centralised: `src/paths.ts` (app data directory,
question-export directory and Downloads default per OS), `src/platform.ts`
(`isWindows`, `isMacOs`), `src/env.ts`, `src/naming.ts` (safe file names) and
`src/version.ts`. `src/types/clock.ts` defines the small clock port and
`src/clock.ts` the production system clock; PDF envelopes, imports, photo file
names and export file names accept that clock for deterministic tests.

### 2.4 PDF rendering

`src/pdf.ts` is only the entry point; the template lives in `src/pdf/`, one file
per responsibility:

| File                                | Draws                                               |
| ----------------------------------- | --------------------------------------------------- |
| `theme.ts`, `layout.ts`             | Colours, paper size, band, sidebar, columns         |
| `header.ts`, `photo.ts`, `fonts.ts` | Header band, name, job title, round photo, fonts    |
| `text.ts`, `section.ts`             | Text, dates, wrapping, section headings and bullets |
| `leftColumn.ts`                     | Contact, skills, languages, certificates            |
| `rightColumn.ts`                    | Profile, work experience, education                 |
| `pagination.ts`                     | New page when the cursor reaches the bottom         |
| `data.ts`                           | Embedded attachments: draft JSON and photo          |

Preview and export use the same `renderSession()` and therefore the same
`pdf-lib` code; there is no second, simplified preview renderer.

**Editable PDF.** `renderPdf` receives one options object with the `Resume`,
optional photo and concept, clock and locale. `src/pdf/data.ts` embeds both
draft and photo with `doc.attach()` as two attachments: `cv-data.json` (the
draft in a `CvExport` envelope with `kind` `cv-maker/cv`, following the
`QuestionExport` pattern) and `cv-foto.<ext>` with raw photo bytes - more
efficient than base64 in JSON. Reading them back uses the
`Names`/`EmbeddedFiles` tree of the PDF catalogue; pdf-lib has no public API, so
`findAttachment()` traverses the name array itself with `PDFDict`, `PDFArray`
and `decodePDFRawStream`. Only the flat array that pdf-lib writes is supported;
deviating or missing structures produce a coded error (`pdf-not-cv-maker`,
`pdf-damaged-data`, ...) resolved to `PdfStrings`/`UiStrings` at the UI
boundary, never a hardcoded Dutch message. Section labels, the licence and
diploma lines and the attachment description come from the `PdfStrings`
dictionary of the active locale; stored answer tokens stay canonical.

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
typed Preact primitives in `src/ui-preact/primitives/` therefore carry the same
platform tabindex facts as the retired `h()` helper; the facts are pinned
structurally in component tests, not with simulated key presses. Layout
primitives own the app frame and main landmark, form primitives own repeated
choice/label/file-input markup, and shared class or ARIA values come from
`UI_CLASS` and `ARIA_ROLE` rather than copied literals.

### 2.6 The wizard - Preact production UI

`ConfirmDialog` isolates the background while open. On close it removes `inert`
only from elements it changed. `DialogError` and `DialogNotice` independently
render feedback as an alert and a status message.

`src/ui-preact/` is the production wizard since the cutover. `wizard-main.tsx`
mounts `WizardApp` into `<main id="app">` of the built `index.html` (titled
**CV-Maker**, embedding the exact legacy `styles.css` through the Vite build).
`WizardApp` composes the framework-independent session controller from
`src/application/` with the desktop runtime ports and owns the screen state:
boot (loading, error with retry, start), the wizard, the done screen and the
native shutdown screen. `wizard.tsx` renders one controller-selected step of
`defaultQuestions()` at a time; `wizard-shell` owns the app frame (topbar plus
sidebar/content/preview zones), `app-topbar.tsx` the brand, step count, progress
strip and topbar actions, `wizard-chrome.tsx` the step rail and previous/next
controls, `live-preview-rail.tsx` the presentational preview rail,
`use-live-preview-status.ts` its Preact wiring, `live-preview-render.ts` the
debounced render/object-URL cycle and `live-preview-status.ts` the pure status
transitions, `storage-control.tsx` the quiet storage footnote in the sidebar
footer, and `wizard-step.tsx` the step header, validation marking and cards.
`screen-shell.tsx` wraps the non-wizard screens (start, done, shutdown, editor)
in the same brand-only topbar so the app always looks like one shell. Field
components live below `src/ui-preact/fields/` with `AnswerField` as the typed
dispatch; every `QUESTION_TYPE` is covered, pinned in the conventions test.
`dom-events.ts` owns every DOM event adapter (`controlValue`, `withValue`,
`preventDefaultThen`, `activateControl`), so `.tsx` files never touch
`currentTarget`; presence fallbacks go through the `or*` helpers in
`src/guards.ts`; presentation decisions live in module-level pure functions
rather than inside components. Forward navigation remains allowed with an
incomplete required answer; the step is marked as validated and shows the
missing required fields when the user returns. Prop types live in
`src/types/ui/`; UI text comes from the `UiStrings` dictionaries through
`useStrings()` (`src/ui-preact/locale-context.ts`), never inline and never from
`src/constants/`. `UiLocaleProvider` picks the locale ephemerally (`?lang=` →
`navigator.languages` → `navigator.language` → `nl-NL`), syncs
`document.documentElement.lang`, feeds `session.controller.setLocale()`,
publishes the locale to the desktop shell and renders the topbar language
switcher plus a fallback notice when the question set lacks the active locale.
Desktop native chrome follows that active locale. Menu navigation reads
`document.documentElement.lang` before navigating and pins the target URL with
`?lang=`, so a menu change does not reset the webview locale. Preview rendering
depends on the concept and render services, not on the dictionary object: error
text reads the current locale through a stable reference, so a language switch
does not regenerate an unchanged PDF.

The card grid has two columns. Textarea, period and group cards span both
columns because composite or long-form content needs the full measure; simple
inputs stay half-width. The layout is a fixed **app shell**: the window never
scrolls: a topbar (brand, step count, 2 px progress strip, Vorige/"Volgende:
‹title›", "Voorbeeld" toggle below 1280 px) and a 220 px sidebar rail (step list
plus "Opnieuw" pinned to its bottom; each step shows a fill tick from
`stepFillState` - single when required answers are done and the step has begun,
double when every field is filled) stay fixed while only `.app-main` scrolls
(`overflow-y: auto`; step changes scroll it back to the top). A `.app-host` flex
wrapper between the app root and `.app-frame` preserves the bounded height
chain, and `.app-main` is `position: relative` so off-screen hidden inputs stay
clipped inside the scroll region instead of growing the document. The app opens
with a skip link that jumps focus to `.app-main`, so keyboard users bypass the
rail and topbar in one Tab. Every form step repeats the topbar navigation as a
`.step-footer` bar (Vorige/Volgende) at the bottom of the form. The topbar
buttons sit above the whole scroll region, so without the footer a long step
would force a Shift+Tab back to them. At ≥ 1280 px a third 380 px column shows
the **live preview rail**, the same real PDF render as the final preview step,
debounced and revoked like it. Below that width the preview starts hidden behind
the topbar "Voorbeeld" toggle that opens it as a fixed side panel closed by an ×
button or Escape. The × also closes the wide column: `wizard-shell` tracks the
dismissal (`hiddenOnWide`) separately from the narrow overlay state, drops the
`--open` class (the column collapses via `display: none`) and shows the toggle
to reopen it. Losing preview availability resets the panel state, so the wide
column reopens by default once the preview becomes available again. On wide
screens the column's left edge carries a focusable `separator` handle: dragging
it or using the arrow keys resizes the rail between 300 and 720 px (bounded by
the space left for the shell), the width is written through a
`--preview-rail-width` custom property and the chosen value persists in
`localStorage` via `local-storage.ts`. The narrow overlay keeps its fixed width.
Focus follows the standard disclosure pattern for both the preview rail and the
step drawer (`use-focus-follow.ts`): opening moves focus into the panel only
when the toggle itself has focus, meaning the user just activated it. Closing
returns focus to the toggle only when focus is inside the closing panel.
Availability- or navigation-driven transitions therefore never steal focus from
the form. The rail renders only while it is visible; closed means no PDF
rendering at all. Below 900 px the sidebar leaves the flow and becomes a fixed
fly-out drawer (`position: fixed`, translated off-canvas until `--drawer-open`):
a menu button at the left of the topbar opens it over a scrim, and it closes on
step selection, topbar previous/next navigation, scrim click, Escape or its ×
button. The drawer carries the whole sidebar, so the storage footnote and
Opnieuw stay reachable on narrow screens. While the drawer is open it traps Tab
inside the panel (`focus-trap.ts`, shared with `ConfirmDialog`), so keyboard
users cannot Tab into the page behind the scrim.

`src/application/save-coordinator.ts` subscribes to controller revisions and
coordinates debounced writes (400 ms) through the injected `ConceptSavePort`
from `src/types/application.ts`. An accepted step change additionally invokes
`saveNow()` after the controller has atomically adopted the target step;
`beforeunload` flushes pending saves best-effort through
`registerLifecycleFlush`. On desktop the ports come from
`src/runtime/desktop/bindings-*.ts`, narrow adapters over the existing bindings:
save, start, photo, render, export, shutdown. `src/ui-preact/wizard-services.ts`
chooses those adapters first and otherwise composes the browser adapters from
`src/runtime/browser/`: an in-memory photo port, a local render port and a
blob-download export port. Whichever photo port wins is wrapped by
`createTranscodedPhotoPort` (`src/runtime/browser/transcoded-photo-port.ts`):
every `save` re-encodes the image to a JPEG of at most `MAX_PHOTO_DIMENSION`
pixels on the longest side when browser imaging is available. The original bytes
pass through when imaging or decoding is unavailable and when a present canvas
or JPEG encoder fails: transcoding is an optimisation and never rejects saving
an otherwise valid photo. The transcoder still distinguishes canvas and encoder
failures with coded errors, so the port boundary makes that fallback explicit.
When IndexedDB is available, `wizard-app.tsx` additionally composes the browser
draft store and storage coordinator. The store keeps concepts and photo bytes in
separate object stores inside one `cv-maker-storage` database and writes or
clears them in one transaction. The coordinator keeps three facts separate: user
intent, established storage mode and the result of the last write or clear. A
draft is temporary by default; only the explicit **Bewaar op dit apparaat**
action writes it. After the first successful write the app requests durable
storage via `navigator.storage.persist()` where available, presented strictly as
a request. Returning to temporary deletes the stored copy first and keeps the
in-memory draft. Coordinator writes, clears and resumes pass through one
operation queue so a late operation cannot interleave inside another storage
mutation. Stored draft summaries expose metadata only, never names or other
answers. Remembered records carry a random writer-session id and a monotonically
increasing storage-write revision; they contain no personal data beyond the
draft.

Browser write ownership uses an exclusive Web Lock named
`cv-maker-active-session`, coordinated by
`src/runtime/browser/browser-tab-coordinator.ts`. A second tab queries that lock
before showing the start screen; if another tab owns it, the new tab chooses
takeover or read-only browsing of stored drafts. `BroadcastChannel` carries only
random session ids with takeover/release events, never draft content. A takeover
first flushes the old writer through the save coordinator; `saveNow()` waits for
any in-flight write and then performs a final write of the latest permitted
state without repeating an unchanged revision. Only afterwards does the old tab
release the lock, become read-only/warned and offer PDF export of the visible
state. Storage writes and destructive actions check the same ownership state, so
operations after the handoff are rejected rather than overwriting the new
owner's session. Central clears cancel the pending debounce first; writes
already in flight stay ordered before the clear. Closing or crashing a writer
releases the Web Lock at browser level; a conflict tab can then complete
takeover explicitly. A persisted `pageshow` refreshes the stored-draft index
after bfcache restoration.

The coordinator and Preact components do not know which runtime implements the
storage ports. PDF import, preview rendering and export load through dynamic
`import()` boundaries so `pdf-lib` stays out of the entry chunk.

The npm toolchain is isolated in `web/`: `package.json`, `package-lock.json` and
`vite.config.js`. `deno task build:web` builds static files into ignored
`dist/web/`; `deno task dev:web` builds and serves them for a plain browser. The
same build copies the web-app manifest and icons and generates `sw.js` after the
hashed assets are known. The service worker precaches the application shell,
code-split PDF chunks, manifest and icons in one content-hashed cache.
Navigations use the network first and fall back to the cached shell both on
network failure and on non-success responses; hashed assets are cache-first.
Activation deletes only older `cv-maker-` caches, never unrelated caches in the
same origin. A new worker waits instead of interrupting work; the wizard shows a
dismissible update notice with a user-controlled refresh action. When answers
are not in a current PDF export, the notice offers immediate export and requires
explicit confirmation before a refresh that can lose them. Activation first
flushes the save coordinator and waits for the browser-storage queue to settle
(an in-flight `SAVING`/`CLEARING` transaction is not interrupted) and only then
sends `SKIP_WAITING`; `controllerchange` reloads. The nested package keeps npm's
lockfile ownership separate from `deno.lock`. `deno task pwa:check` rebuilds the
artifact, verifies that HTML/manifest/worker references are relative, serves it
locally under `/` and `/cv-maker/`, checks runtime assets there and scans the
built JavaScript for `/api` references. Exact pins are in `web/package.json` and
`web/package-lock.json`: Preact `10.29.8`, pdf-lib `1.17.1`, Vite `8.4.0`.
Vite's built-in Oxc transform is used deliberately; `@preact/preset-vite` is not
part of the supply chain.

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
during a running dev session only applies after restart. `src/ui/styles.css` and
`src/ui/favicon.svg` are Vite inputs and need no separate runtime include.

Three runtime facts matter for harnesses:

1. The packaged laufey runtime chooses its own listen port and ignores an
   external `DENO_SERVE_ADDRESS`; the real address appears on stdout as
   `Listening on http://127.0.0.1:<port>/`.
2. `win.executeJs` does not return the bare script result but a wrapper
   `{ ok, value }`.
3. `deno desktop` without `--hmr` only compiles and bundles - with the default
   output from `deno.json`, so an unqualified side compile overwrites
   `dist/CV-Maker.app`. Running a script in the webview runtime requires `--hmr`
   and an explicit `--output` outside `dist/`, exactly what
   `scripts/wizard-packaged-check.ts` does.

`deno task wizard:packaged` is the automated production proof. It clones
`dist/CV-Maker.app` into a temporary directory, temporarily renames the repo's
`dist/web` so a repo read is impossible, starts the cloned binary with a
temporary working directory, and checks the wizard html and the hashed asset
over HTTP including content types, cache policy and exact byte size - plus
retired `/probe/` and `/app.js` routes answering 404. It then compiles
`scripts/wizard-webview-harness.ts` into its own temporary bundle, navigates a
real WKWebView window to the packaged server's `/` with `?lang=nl-NL`, registers
the same desktop bindings against the temporary data directory, clicks _Nieuwe
CV maken_ on the start screen, types a sentence character by character into
`#veld-basics-name` through real `InputEvent` dispatches and asserts the value
and focus. The harness keeps the window alive one second after the final
keystroke so the 400 ms debounce can settle; the check then waits for the
isolated `.concept.json` so the debounced autosave through `saveConcept` is
proven end to end. Only its own child processes are stopped; the temporary
directory is removed and the rename reverted in `finally`.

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
exact file manifest. The app prefix and project base are shared artifact
constants; the checker derives served app routes from `APP_BUNDLE_ROOT_FILES`.
`deno task pages:check` verifies the exact file set, checksums, internal links,
language attributes and `hreflang` alternates, absence of scripts and forms on
information pages, and serves the artifact from both `/` and `/cv-maker/`. For
manual design review, `deno task site:serve` builds, serves and rebuilds
`dist/site` on port 8001 while watching `site/`, and `deno task pages:serve`
builds and serves the combined artefact on port 8002; they use
`scripts/site-dev.ts` and `scripts/serve-static.ts` respectively. This is local
artifact evidence only; real Pages headers, DNS, deployment and installation
evidence remain external release checks.

## 3. The main flows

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
debounced write after 400 ms, an accepted step change writes immediately and a
queued follow-up write covers revisions arriving during an in-flight save.

**Leaving the wizard.** Every step offers _Opnieuw_ to return to the start
screen. On desktop, or in a browser after remembered storage is established, the
autosaved draft makes the exit silent and resumable - no confirmation. In a
memory-only browser session a confirmation dialog warns that data is not kept
and offers _Opslaan_ to export the PDF from within the dialog: a successful
export exits immediately, a cancelled or failed one keeps the dialog open and
reports the failure honestly. Without export capability the dialog degrades to a
plain confirm. With empty answers the exit is always immediate. In a plain
browser the sidebar foot additionally offers **"Terug naar de website"**, a
relative link (`../`) back to the information site that shares the Pages
artefact, the browser-mode way to leave the app. The unload guard still warns
when unremembered answers would be lost. On desktop the link is absent because
the window itself is the app boundary.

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

**Closing.** The window listener in `main.ts` blocks `close` and calls
`window.cvShutdown()`. The shutdown screen offers wipe-and-close, save-and-close
and back-to-the-wizard actions in the active locale; the first two save first
and then call `closeApp` with `clear` true and false respectively. Without a
webview or on error, the app falls back to a localised `confirm()` question.

## 4. Where the data lives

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

## 5. File map

```
main.ts                  entry point: window, menu, router and static bundle serving
deno.json                tasks, app metadata, permissions, imports
schema.json              JSON Resume schema
assets/icons/            generated app icons for macOS and Windows
src/
├── application/         pure draft, validation, session and PDF use cases
├── bindings.ts          handler contract for both transports
├── binary.ts            safe byte copies for Blob/Response/digest boundaries
├── clock.ts             production system clock
├── cv-import.ts         persistence adapter for an imported PDF
├── desktop.ts           accessor for Deno.BrowserWindow
├── exporter.ts          desktop adapter for rendering and exporting
├── answers.ts, env.ts, platform.ts, paths.ts, media.ts, naming.ts, version.ts
├── public-site.ts       localised public-site route/link derivation
├── guards.ts            type and empty checks
├── coded-error.ts       coded UI errors resolved to dictionary text
├── locales.ts           locale pick/resolve helpers and error text
├── locales/             ui-*/pdf-*/site-* string dictionaries per locale
├── question-type.ts     predicates for question types
├── question-transform.ts predicate for transform values
├── questions.ts         default set (7 steps, nl-NL + en-GB)
├── questions-io.ts      import/export of questions
├── resume.ts            answers → JSON Resume
├── photo-reference.ts   portable photo reference for the pure mapping
├── session.ts           façade: loadState + re-exports
├── storage.ts           atomic reads/writes and unique paths
├── validate.ts          validation of questions and draft
├── validation-error.ts  structural validation details inside coded errors
├── selftest.ts          smoke test through the webview
├── constants/           values you compare (single source)
├── types/               all standalone type definitions per domain
├── store/               storage per domain: concept, photos, questions
├── runtime/desktop/     desktop adapters behind runtime ports
├── runtime/browser/     browser storage, tab, render, photo and export adapters
├── transport/           bridge and encoding for desktop bindings
├── pdf.ts               PDF entry point
├── pdf/                 one file per drawing element
├── ui-preact/           the production wizard and question editor (Preact/TSX)
└── ui/
    ├── styles.css       shared application stylesheet, embedded by Vite
    ├── fonts/           self-hosted Inter/Plus Jakarta Sans woff2 (OFL)
    └── favicon.svg      vector source of the logo and favicon
scripts/                 desktop development/checking, sample PDFs, static site/Pages
                         checks, PWA checks and release packaging/assembly
tests/                   deno test, scanner, Preact harness and webview helpers
web/                     isolated pinned npm/Vite toolchain and lockfile
docs/                    planning, architecture, data model, design, conventions
```

## 6. Conventions and enforcement

Three rules are automatically checked by `tests/conventions_test.ts` with the
scanner in `tests/source-scan.ts`:

- standalone `type`/`interface` definitions belong in `src/types/`;
- strings you compare belong in `src/constants/`, and classifications are used
  through predicates (`isGroup`, `isPresent`, `isYes`, `isDoneScreen`, `isPng`,
  …);
- no comments in `src/`, `scripts/`, `main.ts` and the scanned Vite probe
  config.

The same source rules apply to the `.tsx` probe files; `tests/scan-tsx_test.ts`
proves that scanner path with fixtures. The scanner also checks bare empty
checks (`.length === 0`, `.filter(Boolean)`) and maintains a short list of
permitted language-fact literals (`isWindows`, `isMacOs` in `src/platform.ts`).
Violations fail with file, line number and rule. See the
[full rules](conventions.md) and the
[guide to composing pure functions](../AGENTS.md#compose-pure-functions).

`tests/boundary-scan_test.ts` also scans static imports transitively. Under
`src/application/`, imports from `src/ui*`, `deno-dom` or a DOM/framework
package, `node`/`std` filesystem or path modules, `src/env.ts`, `src/paths.ts`,
`src/platform.ts`, `src/storage.ts`, `src/store/` and `src/runtime/` are
forbidden; the application allowlist is deliberately empty. Under `src/pdf.ts`
and `src/pdf/`, `src/ui*`, `deno-dom` and DOM/framework packages are forbidden.
Type-only imports are scanned conservatively as ordinary static imports.

The presentation layer has its own boundary: `.tsx` files may import only
`preact` and project modules - never `node:`, `jsr:`, `npm:` or other framework
packages, and never `src/env.ts`, `src/paths.ts`, `src/platform.ts`,
`src/storage.ts`, `src/store/` or `src/ui.ts`. `currentTarget` is allowed only
in `src/ui-preact/dom-events.ts`.

The Preact component tests use the patched deno-dom harness in
`tests/preact-harness.ts`, which supplies form-control values, event properties,
a small style object and a deterministic effect scheduler. It does not measure
layout, move real focus or model the caret; those remain browser or
native-webview evidence.

## 7. Verification

Tasks and working method: `README.md`. Automation boundary: tests cover the pure
logic (mapping, validation, storage, transport, PDF layout) and the conventions;
PDF visual quality and real key presses are assessed manually. The
`CV_SELFTEST=1` smoke test is a static import, so `deno desktop` includes it in
the compiled runtime. It navigates the wizard to `nl-NL` before driving it
because its interaction fixtures use the Dutch labels; broader start-screen
interaction remains manual platform evidence.

### Desktop identity

`desktop:doctor` reads configuration and available bundles, and has
`desktop-inspect.swift` examine registered project instances through
Foundation/AppKit. A generic laufey host can also be linked to the project via
its working directory (`lsof`); WebKit helper processes are not app bundles and
are excluded. The native output is JSON; `desktop-diagnostics.ts` validates the
structure and compares values with the central identity. Both the **registered**
bundle path and the physical path remain recorded - resolving only the symlink
would hide the original regression. Physical paths use POSIX `realpath`:
otherwise Foundation can normalise `/private/var` differently from the
executable started via `pwd
-P`.

`desktop:check` uses `prepareLaufeyDevDir(root, cachedSource)` and the same
start-up arguments as dev. It copies cached npm/remote/runtime files to a
temporary Deno cache, uses its own backend, output, data and export directories
and starts the real `main.ts` with HMR - this also prevents Deno's HMR output
from overwriting the existing project cache (`--output` alone is insufficient
for that). Swift checks names and paths; the window server supplies the number
of real windows per PID. The task waits a bounded time for a test instance with
a window. `CV_SELFTEST` is off. In `finally`, only the task's own Deno process
and apps under the unique temporary executable location are terminated; the
clean-up reads PID/executable paths via `ps`, so a test process not yet
registered with AppKit is also recognised - a matching name alone is no reason
to stop it. After confirmed shutdown the temporary directory is removed; on
clean-up failure it is retained and the task fails. SIGINT/SIGTERM route through
the same clean-up.

`desktop:doctor` exits 0 when the configuration and all found bundles are
correct and at least one active project instance matches; exit 1 follows on any
deviation, inspection error or absent active instance. Missing bundles are
reported as not verified, never built. `desktop:check` exits 0 on success and 1
on deviation, timeout or interruption. On non-macOS platforms the native check
reports unsupported with exit 1, while doctor still verifies the shared
configuration.

The reference version is in `TESTED_DENO_VERSION` - a different version warns
but is not automatically blocked. The selected backend source path is shown,
including the backend version; this is not an assumption that that backend
always belongs to a particular Deno version. Missing cache or Swift toolchain
produces an actionable error, not a hidden production build. Native tasks
require macOS; outside macOS no native success is implied. `verify` retains its
existing permissions and does not start a GUI.

`tests/desktop-diagnostics_test.ts` covers incomplete reports, configuration
drift, no/multiple instances and false-positive process metadata. The separate
`desktop:check --negative-alias` starts a temporary variant without physical
path resolution and is expected to fail. No automatic step assesses the visible
Cmd+Tab name, Dock icons or the application menu; manual acceptance is in
[roadmap.md](roadmap.md).

## References

| Document                                         | Contents                                                   |
| ------------------------------------------------ | ---------------------------------------------------------- |
| [data-model.md](data-model.md)                   | Questions file, draft, `qid` rules, mapping to JSON Resume |
| [pwa-architecture.md](pwa-architecture.md)       | Browser/desktop runtime composition and static artefact    |
| [privacy-and-storage.md](privacy-and-storage.md) | Privacy promises and storage state machine                 |
| [pwa-contracts.md](pwa-contracts.md)             | Session, storage and runtime contracts                     |
| [pwa-verification.md](pwa-verification.md)       | Evidence and open external verification                    |
| [design.md](design.md)                           | Design and styling                                         |
| [conventions.md](conventions.md)                 | Code conventions and enforcement                           |
| `README.md`                                      | Quick start, tasks, status                                 |
| `schema.json`                                    | JSON Resume schema                                         |
