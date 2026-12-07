# Architecture — CV-maker

_As-built overview: this document describes the code as it currently stands and
is updated with every change. For the data contracts, see the
[Data model](data-model.md); for browser/PWA distribution, see
[pwa-architecture.md](pwa-architecture.md); and for the code rules, see
[conventions.md](conventions.md)._

## 1. The big picture

CV-maker has two runtime compositions around the same application and domain
code. The desktop app is a single Deno program (`main.ts`) with an OS webview as
its window; desktop logic that touches files lives in the Deno runtime. The
browser/PWA composition is a static bundle that runs the same wizard, PDF and
storage use cases locally without a backend. No database, no network application
API and no server-side CV processing exists in either runtime.

```mermaid
flowchart TD
    W["webview — WKWebView on macOS, WebView2 on Windows<br>the Preact/Vite bundle on / and /beheer"] --> C["typed desktop bindings"]
    C -- "desktop: win.bind()" --> H
    H["src/bindings.ts<br>one handler set"] --> B["src/transport/bridge.ts<br>decode / encode"]
    B --> F["src/session.ts<br>façade"]
    F --> S["src/store/<br>app data directory"]
    F --> E["src/exporter.ts<br>PDF to a consciously chosen file"]
    F --> Q["src/questions-io.ts<br>questions file"]
    F --> R["src/resume.ts + src/pdf/<br>JSON Resume → PDF"]
```

This separation is deliberate: the webview does not know any file paths and the
Deno side does not know the DOM. They communicate only through the handler
contract in `src/bindings.ts`.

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

### 2.1 Entry point — `main.ts`

`main.ts` first determines whether a `BrowserWindow` constructor is available
(`src/desktop.ts`). If so, it is a desktop build: the window is constructed, the
handlers are registered, the menu and close confirmation are installed, and
`CV_SELFTEST=1` attempts to start the smoke test (see §7). If not, the app runs
in browser development mode.

`Deno.serve(handle)` serves the built UI in both cases. The router tries the
Preact pages `/` and `/beheer`, then the immutable bundle assets below
`/assets/`, and finally 404. Both pages receive the same built `index.html` from
the Vite bundle in `dist/web/`, read through `src/app-assets.ts` resolved
against `import.meta.url`, so the same code path serves the real files in
development and the embedded files in the packaged app. Without a built bundle
those pages answer 503 with the instruction to run `deno task build:web`; `dev`
and `dev:web` run that build first. The probe route, the legacy editor routes
and the development `POST /api` transport are retired and answer 404. The server
therefore contains no business logic: every desktop action goes through a native
binding. `Deno.serve` reads `DENO_SERVE_ADDRESS` in the format `tcp:host:port`
(`tcp:127.0.0.1:8765`); `host:port`, `http://` and `tcp://` are rejected.

Two special cases live in `main.ts` rather than in the handler set:

- `closeApp` closes the window and toggles the `allowClose` flag so that the
  `close` listener does not ask for confirmation again.
- The close prompt first tries `window.cvShutdown()` in the webview (the in-app
  screen). Only if that fails does the app fall back to `confirm()`.

`deno task dev` starts `scripts/dev-desktop.ts`. On macOS,
`scripts/laufey-dev-backend.ts` then creates a project-specific copy of Deno's
webview host in `.laufey-dev/`. The actual bundle directory is called
`CV-Maker.app`, the executable `CV-Maker`, and the bundle ID
`com.simplecv.cv-maker`. The path `laufey_webview.app` required by Deno is a
relative symbolic link to `CV-Maker.app`. The thin launcher `laufey_webview`
uses `pwd -P`, so the executable starts through the physical bundle path.
Without that step, macOS still registers the app under the alias path and the
file display name remains `laufey_webview`, even when
`NSRunningApplication.localizedName` already reports `CV-Maker`. Therefore, in
addition to the process name, check `bundleURL` and the file display name;
Cmd+Tab itself is assessed manually. Regression tests are in
`tests/desktop-branding_test.ts`.

`LAUFEY_DEV_DIR` is an internal Deno mechanism, not a stable public API. Recheck
this integration when upgrading Deno. Outside macOS, the script starts
`deno desktop --hmr` unchanged. `scripts/desktop-launch.ts` shares the HMR
arguments with the isolated desktop check. `APP_BUNDLE_FILE` is derived from
`APP_NAME`; tests compare the name, identifier and output paths with
`deno.json`. The existing app data directory `CV-maker` remains unchanged.

### 2.2 One contract, two transports

`createHandlers()` in `src/bindings.ts` gathers the handlers and gives them the
same names as the bindings:

| Handler                                                 | Purpose                                                  |
| ------------------------------------------------------- | -------------------------------------------------------- |
| `loadState`                                             | Load questions, draft and app version at startup         |
| `saveConcept` / `clearConcept`                          | Save the draft atomically; clear the draft and its photo |
| `renderPdf`                                             | PDF bytes for the preview (`renderSession`)              |
| `exportSession` / `finishSession`                       | Native-save export; legacy combined finish binding       |
| `savePhoto` / `loadPhoto` / `deletePhoto`               | Manage the photo in the app data directory               |
| `saveQuestions` / `exportQuestions` / `importQuestions` | Question management with `qid` reuse                     |

`registerBindings()` applies `bridgeHandler` from `src/transport/bridge.ts` to
each of those handlers. That function decodes the arguments and encodes the
result. The production wizard uses `exportSession` plus `clearConcept` as
separate ports; the combined `finishSession` binding remains as a legacy
compatibility handler but is not the production finish flow. The production
browser composition does not use these desktop handlers: it runs the same
application use cases locally. The former development-only `POST /api` transport
is removed together with the legacy editor.

#### Binary data

The bridge transports JSON and cannot pass a `Uint8Array`. Both transports wrap
bytes as `{ __bytes: "<base64>" }`:

- webview adapter: `encodeValue()` before the call and `decodeValue()` on the
  result through the typed binding ports;
- Deno: `decodeValue()` on the arguments, `encodeValue()` on the result
  (`src/transport/encoding.ts`).

The key `__bytes` is in `src/constants/transport.ts`. Photo bytes for the
preview and PDF bytes for the export therefore survive the JSON bridge.

### 2.3 Façade and domain

`src/session.ts` is a thin façade: it re-exports the functions from
`src/store/`, `src/application/`, `src/exporter.ts` and `src/questions-io.ts`,
and adds `loadState()`. The handlers import only from this façade and do not
know in which file the storage actually resides.

- **`src/store/concept.ts`** reads and writes the draft file; clearing it also
  removes the associated photo.
- **`src/store/photos.ts`** and **`src/media.ts`** manage the photos in the app
  data directory (MIME type, extension, file name).
- **`src/store/questions.ts`** stores the questions file; the default set (seven
  steps) is in `src/questions.ts`.
- **`src/storage.ts`** is the layer for atomic writes (temporary file + rename),
  reads and unique paths.
- **`src/application/render-concept-pdf.ts`** is the pure render use case: it
  maps a draft and question set to JSON Resume and renders bytes without reading
  a store or the filesystem. Photo answers first become a portable
  `cv-photo:<file>` reference through `src/photo-reference.ts`; resolving that
  reference is injected per runtime.
- **`src/application/draft-operations.ts`** contains the immutable draft
  operations (create, answer, remove, timestamp and last step).
  **`src/application/answer-validation.ts`** contains the pure completion and
  year-input validation extracted from the legacy fields.
  **`src/application/session-controller.ts`** is the small framework-independent
  controller that publishes frozen snapshots with `revision`, `questions`,
  `concept` and `stepIndex`.
- **`src/application/export-concept-pdf.ts`** renders and exports through the
  `PdfExportPort` destination port. The port receives bytes, page count and a
  suggested base name; `null` means the user cancelled destination selection.
- **`src/runtime/desktop/pdf-export.ts`** is the desktop destination adapter: it
  timestamps the suggested file name, asks the injected target chooser and
  writes only the consciously chosen path. `null` from the chooser is a neutral
  cancellation. **`src/runtime/desktop/save-dialog.ts`** supplies the native
  chooser: macOS uses `osascript` with the OS Downloads folder; Windows uses a
  PowerShell `SaveFileDialog` with Downloads as initial directory. No fallback
  silently writes elsewhere. **`src/runtime/desktop/photo-reference.ts`**
  resolves the portable photo reference to the legacy app-data path and
  platform-specific `file:` URI.
- **`src/exporter.ts`** is the desktop adapter for rendering and exporting:
  `renderSession()` loads the question set and photo and delegates to
  `renderConceptPdf()` with the desktop photo-reference adapter.
  `exportSessionWithSaveDialog()` delegates to `exportConceptPdf()` with the
  native target chooser and preserves the `PdfWriter`/chooser injection seams;
  cancellation returns `null` and writes nothing.
  `finishSessionWithSaveDialog()` clears the draft only after a successful
  chosen write.
- **`src/application/decode-cv-pdf.ts`** decodes the embedded draft data and
  photo bytes without writing anything.
- **`src/application/question-compatibility.ts`** classifies the question-set
  reference embedded in an imported PDF. Matching sets open silently, a newer or
  older version of the same set opens with an informative notice, and an unknown
  set requires the explicit import-conflict choice before adoption. Adoption
  moves the draft reference to the active set while retaining all answers by
  `qid`; photo bytes are persisted only after that choice.
- **`src/cv-import.ts`** is the persistence adapter for a decoded PDF:
  `importCvPdf()` saves the photo again in the photo store through the
  `PhotoStore` port and restores the photo answer. PDFs larger than
  `MAX_PDF_BYTES` (20 MB) and photos larger than `MAX_PHOTO_BYTES` are rejected
  with a Dutch error; a deviating `kind` or `schemaVersion` in the attachment
  gets its own message.
- **`src/types/storage.ts`** describes the narrow `ConceptStore`, `PhotoStore`,
  `PdfWriter` and `PdfExportPort` ports. `src/store/concept.ts`,
  `src/store/photos.ts` and `src/runtime/desktop/pdf-export.ts` implement them
  structurally for the desktop filesystem.
- **`src/questions-io.ts`** handles import/export of the questions file and
  reuses answers by `qid`. `src/validate.ts` validates both the questions file
  and the draft.

Paths and environment are centralised: `src/paths.ts` (app data directory and
question-export directory and Downloads default per OS), `src/platform.ts`
(`isWindows`, `isMacOs`), `src/env.ts` (environment variables), `src/naming.ts`
(safe file names) and `src/version.ts`. `src/types/clock.ts` defines the small
clock port and `src/clock.ts` provides the production system clock; PDF
envelopes, imports, photo file names and export file names accept that clock for
deterministic tests.

### 2.4 PDF rendering

`src/pdf.ts` is only the entry point. The actual template is in `src/pdf/`, one
file per responsibility:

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

**Editable PDF.** In addition to the `Resume` and the photo, `renderPdf` also
receives the `ConceptFile`. `src/pdf/data.ts` embeds those data with
`doc.attach()` as two attachments: `cv-data.json` (the draft in a `CvExport`
envelope with `kind` `cv-maker/cv`, following the pattern of `QuestionExport`)
and `cv-foto.<ext>` with the raw photo bytes — more efficient than base64 in the
JSON. Reading them back uses the `Names`/`EmbeddedFiles` tree of the PDF
catalogue; pdf-lib has no public API for this, so `findAttachment()` traverses
the name array itself with `PDFDict`, `PDFArray` and `decodePDFRawStream`. Only
the flat array that pdf-lib writes itself is supported; deviating or missing
structures produce a Dutch error.

### 2.5 The question editor — Preact management UI

The question editor on `/beheer` is part of the same Preact/Vite bundle as the
wizard. `wizard-main.tsx` chooses `EditorApp` by pathname. `EditorApp` uses a
small runtime-neutral controller
(`src/application/question-editor-controller.ts`) and a desktop-only port
(`src/runtime/desktop/bindings-question-editor-port.ts`) for loading, saving,
exporting and importing the questions file. Editing updates immutable
question-set snapshots; saving increments `version` and stamps `updatedAt` in
the application layer rather than in a DOM event handler.

The editor components are small and recursive: `editor-step.tsx` renders a step,
`editor-question.tsx` renders one question and its type-specific metadata, and
`editor-fields.tsx` contains the compact labelled inputs. Group questions render
their child questions through the same component, so nested groups use one code
path. UI strings live in `src/constants/editor.ts`; editor contracts live in
`src/types/editor.ts` and `src/types/ui/editor.ts`.

In a plain browser there are deliberately no question-file bindings. `/beheer`
then shows the honest Dutch unavailable state and links back to the wizard; it
never falls back to a server API. In the desktop app the application menu still
navigates the same window between `/` and `/beheer`, so wizard and editor never
share a mounted application state.

**WKWebView peculiarity.** Without the system setting "Toetsenbordnavigatie",
WebKit skips buttons, radio buttons, checkboxes and `summary` when tabbing. The
typed Preact primitives in `src/ui-preact/primitives/` therefore carry the same
platform tabindex facts as the retired legacy `h()` helper; the facts are pinned
structurally in the component tests rather than with simulated key presses.

### 2.6 The wizard — Preact production UI

`src/ui-preact/` is the production wizard since the cutover. `wizard-main.tsx`
mounts `WizardApp` into `<main id="app">` of the built `index.html` (titled
**CV-Maker**, embedding the exact legacy `styles.css` through the Vite build).
`WizardApp` composes the framework-independent session controller from
`src/application/` with the desktop runtime ports and owns the screen state:
boot (loading, error with retry, start), the wizard, the done screen and the
native shutdown screen. `wizard.tsx` renders one controller-selected step of
`defaultQuestions()` at a time; `wizard-shell` owns the rail/content split,
`wizard-chrome.tsx` the rail, progressbar and previous/next controls, and
`wizard-step.tsx` the step header, validation marking, cards and navigation.
Field components live below `src/ui-preact/fields/` with `AnswerField` as the
typed dispatch; every `QUESTION_TYPE` is covered, pinned in the conventions
test. Forward navigation remains allowed with an incomplete required answer; the
step is marked as validated and shows the missing required fields when the user
returns. Prop types live in `src/types/ui/`; wizard copy is centralised in
`src/constants/`.

The card grid has two columns. Textarea, period and group cards span both
columns because composite or long-form content needs the full measure; simple
inputs stay half-width. Below 900 px the shell becomes one `minmax(0, 1fr)`
column, so the horizontal step rail scrolls inside its own track instead of
widening the page.

`src/application/save-coordinator.ts` subscribes to controller revisions and
coordinates debounced writes (400 ms) through the injected `ConceptSavePort`
from `src/types/application.ts`. An accepted step change additionally invokes
the coordinator's immediate `saveNow()` after the controller has atomically
adopted the target step, and `beforeunload` flushes pending saves best-effort
through `registerLifecycleFlush`. On the desktop the ports come from
`src/runtime/desktop/bindings-*.ts`, narrow adapters over the existing bindings:
save, start, photo, render, export and shutdown.
`src/ui-preact/wizard-services.ts` chooses those adapters first and otherwise
composes the browser adapters from `src/runtime/browser/`: an in-memory photo
port, a local render port and a blob-download export port. When IndexedDB is
available, `wizard-app.tsx` additionally composes the browser draft store and
storage coordinator. The store keeps concepts and photo bytes in separate object
stores inside one `cv-maker-storage` database and writes or clears them in one
transaction. The coordinator keeps three facts separate: the user's intent, the
established storage mode and the result of the last write or clear. A draft is
temporary by default; only the explicit **Bewaar op dit apparaat** action writes
it. After the first successful write the app requests durable browser storage
through `navigator.storage.persist()` where available, while the UI presents
that strictly as a request rather than a guarantee. Returning to temporary
deletes the stored copy first and keeps the in-memory draft intact. Coordinator
writes, clears and resumes pass through one operation queue, so a late operation
cannot interleave inside another storage mutation. Stored draft summaries expose
metadata only, never names or other answers. Remembered records additionally
carry a random writer-session id and a monotonically increasing storage-write
revision; they contain no personal data beyond the draft itself.

Browser write ownership uses an exclusive Web Lock named
`cv-maker-active-session`, coordinated by
`src/runtime/browser/browser-tab-coordinator.ts`. Opening a second browser tab
queries that lock before showing the start screen. If another tab owns it, the
new tab chooses between taking over and read-only browsing of stored drafts.
`BroadcastChannel` carries only random session ids with takeover/release events,
never draft content. A takeover first flushes the old writer through the save
coordinator; `saveNow()` itself waits for any in-flight write and then performs
a final write of the latest permitted state, without repeating a write when the
revision is unchanged. Only afterwards does the old tab release the lock, become
read-only/warned and offer PDF export of the visible state. Storage writes and
destructive storage actions check the same ownership state, so operations
arriving after the handoff are rejected rather than overwriting the new owner's
session. Central clears cancel the pending debounce before clearing; writes
already in flight stay ordered before the clear. Closing or crashing a writer
releases the Web Lock at browser level; a conflict tab can then complete
takeover explicitly. A persisted `pageshow` refreshes the stored-draft index
after bfcache restoration.

The coordinator and the Preact components do not know which runtime implements
the storage ports. PDF import, preview rendering and export load through dynamic
`import()` boundaries so `pdf-lib` stays out of the entry chunk.

The npm toolchain is isolated in `web/`: `package.json`, `package-lock.json` and
`vite.config.js`. `deno task build:web` builds static files into ignored
`dist/web/`; `deno task preview:web` serves them for a plain browser. The same
build copies the web-app manifest and icons and generates `sw.js` after the
hashed assets are known. The service worker precaches the application shell,
code-split PDF chunks, manifest and icons in one content-hashed cache.
Navigations use the network first and fall back to the cached shell both when
the network fails and when the server returns a non-success response; hashed
assets are cache-first. Activation deletes only older `cv-maker-` caches, never
unrelated caches in the same origin. A new worker waits instead of interrupting
work; the wizard offers a user-controlled **Vernieuwen** action. That action
first flushes the save coordinator and waits for the browser-storage queue to
settle, so an in-flight `SAVING`/`CLEARING` transaction is not interrupted, and
only then sends `SKIP_WAITING`; `controllerchange` reloads. The nested package
keeps npm's lockfile ownership separate from `deno.lock`. `deno task pwa:check`
rebuilds the artifact, verifies that HTML/manifest/worker references are
relative, serves the artifact locally under both `/` and `/simplecv/`, checks
the runtime assets there and scans the built JavaScript for `/api` references.
The exact pins are in `web/package.json` and `web/package-lock.json`: Preact
`10.29.8`, pdf-lib `1.17.1` and Vite `8.4.0`. Vite's built-in Oxc transform is
used deliberately; `@preact/preset-vite` is not part of the supply chain.

### 2.7 Packaged wizard assets

`deno task build` first runs the Vite build and then compiles with
`--include dist/web`. The development launcher `scripts/desktop-launch.ts`
passes the same include, because `deno task dev` also compiles `main.ts` into a
dylib in the compile cache: without the embedded bundle the relative resolution
below would point into that cache and `/` would answer 503. `deno desktop`
embeds the directory in the compiled binary exactly like `deno compile`: the
files land in an embedded virtual filesystem that preserves the repo-relative
layout. In the running binary `import.meta.url` points into that virtual
filesystem and `Deno.readTextFile` resolves those URLs transparently. Because
`main.ts`, `src/` and `dist/web/` share the project root, the relative
resolution `new URL("../dist/web/", import.meta.url)` is the same in development
and in the packaged app; the process working directory plays no role. Hashed
assets below `assets/` are served as immutable; the HTML stays `no-store`. The
embedded copy is frozen at compile time, so a wizard rebuild during a running
dev session only applies after a restart. `src/ui/styles.css` and
`src/ui/favicon.svg` are inputs to the Vite build and therefore need no separate
runtime include.

Three runtime facts matter for harnesses. First, the packaged laufey runtime
chooses its own listen port and ignores a `DENO_SERVE_ADDRESS` passed from
outside; the real address appears on stdout as
`Listening on
http://127.0.0.1:<port>/`. Second, `win.executeJs` does not return
the bare script result but a wrapper `{ ok, value }`. Third, `deno desktop`
without `--hmr` only compiles and bundles — with the default output from
`deno.json`, so an unqualified side compile overwrites `dist/CV-Maker.app`.
Running a script in the webview runtime requires `--hmr` and an explicit
`--output` outside `dist/`, exactly what `scripts/wizard-packaged-check.ts`
does.

`deno task wizard:packaged` is the automated production proof. The task clones
`dist/CV-Maker.app` into a temporary directory, temporarily renames the repo's
`dist/web` so a repo read is impossible, starts the cloned binary with a
temporary working directory, and checks the wizard html and the hashed asset
over HTTP including content types, cache policy and the exact byte size — plus
the retired `/probe/` and `/app.js` routes answering 404. It then compiles
`scripts/wizard-webview-harness.ts` into its own temporary bundle, navigates a
real WKWebView window to the packaged server's production route `/`, registers
the same desktop bindings against the temporary data directory, clicks _Nieuwe
cv maken_ on the start screen, types a sentence character by character into
`#veld-basics-name` through real `InputEvent` dispatches and asserts the value
and focus. The harness keeps the window alive for one second after the final
keystroke so the 400 ms debounce can settle before the window closes. The check
then waits for the isolated `.concept.json` so the debounced autosave through
`saveConcept` is proven end to end. Only its own child processes are stopped;
the temporary directory is removed and the rename is reverted in `finally`.

## 2.8 Public information site and Pages artifact

The public information site is separate static content under `site/`: one HTML
template, seven Dutch page fragments and one stylesheet. `deno task site:build`
renders real HTML files into `dist/site` without JavaScript, forms, cookies,
analytics, external fonts or third-party requests. The pages state privacy and
release boundaries rather than repeating unverified marketing claims. Repository
workflows validate the Pages artefact and assemble desktop release candidates,
but deployment and release publication remain protected environment actions.

`deno task pages:build` combines that site with the PWA build into `dist/pages`:
information at `/`, the application under `/app/`, plus `SHA256SUMS.txt` and an
exact file manifest. `deno task pages:check` verifies the exact artifact file
set, checksums, internal links, absence of scripts and forms on information
pages, and serves the artifact successfully from both `/` and `/simplecv/`. This
is local artifact evidence only; real Pages headers, DNS, deployment and
installation evidence remain external release checks.

## 3. The main flows

**Start-up.** On the desktop the wizard boots through the start port
(`loadState`): the façade reads the questions file and the draft. In a browser
with IndexedDB the storage coordinator instead lists stored draft summaries. The
start screen offers: start a new CV, open a previously exported PDF, or
resume/delete an individual stored draft. Starting a new browser draft does not
delete other remembered drafts. A legacy desktop draft without answers is
cleared during boot.

**Opening an existing CV.** The start screen offers a file picker for a PDF. The
bytes go through `importPdfDraft` (`src/application/pdf-import.ts`): the pure
decoder reads the attachments, the photo goes back into the photo store through
the photo port and the `basics.photo` answer points to that file again. The
controller adopts the draft and one immediate save attempt follows (persistent
on desktop, a successful no-op while the browser draft is temporary); the wizard
opens at the most recently visited step.

**Filling in and autosave.** Every field reports its answer intent to the
session controller, which owns the immutable draft by `qid`. The save ordering
lives in `src/application/save-coordinator.ts` (§2.6): revisions coalesce into
one debounced write after 400 ms, an accepted step change writes immediately and
a queued follow-up write covers revisions that arrive during an in-flight save.

**Leaving the wizard.** Every step offers _Opnieuw_ to return to the start
screen. On the desktop, or in a browser after remembered storage has been
established, the autosaved draft makes the exit silent and resumable, so no
confirmation appears. In a memory-only browser session a confirmation dialog
warns that the data is not kept and offers _Opslaan_ to export the PDF from
within the dialog — a successful export exits immediately, a cancelled or failed
one keeps the dialog open and reports the failure honestly. Without export
capability the dialog degrades to a plain confirm. With empty answers the exit
is always immediate.

**Preview and export.** The final wizard step renders the preview through the
render port (`renderPdf` on the desktop, the same pure use case locally in a
plain browser) and displays the bytes as a blob URL in an iframe, owned and
revoked by the effect that created it. Export (`Opslaan als PDF`) goes through
the export port (the native save-dialog binding on the desktop, the save picker
or blob download in a plain browser) and never clears anything. Finishing is a
separate action: it is enabled only after a current successful export, asks for
explicit confirmation and only then clears draft and photo. The file name and
the choices for the customer are in the README.

**Question management.** In the desktop app `/beheer` reads and writes the
questions file via `saveQuestions`, and exports/imports it via `exportQuestions`
/ `importQuestions`. In a plain browser the same editor shell deliberately shows
its unavailable state because those file bindings do not exist. The rules for
`qid` reuse during import are in the [Data model](data-model.md).

**Closing.** The window listener in `main.ts` blocks the `close` and calls
`window.cvShutdown()`. The shutdown screen offers "Gegevens wissen en sluiten",
"Bewaren en sluiten" and "Terug naar de wizard"; the first two save first and
then call `closeApp` with `clear` set to true and false respectively. Without a
webview or in case of an error, the app falls back to `confirm()`.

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
production CV save dialog. Desktop writing is atomic, so that a crash does not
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
├── clock.ts             production system clock
├── cv-import.ts         persistence adapter for an imported PDF
├── desktop.ts           accessor for Deno.BrowserWindow
├── exporter.ts          desktop adapter for rendering and exporting
├── answers.ts, env.ts, platform.ts, paths.ts, media.ts, naming.ts, version.ts
├── guards.ts            type and empty checks
├── question-type.ts     predicates for question types
├── questions.ts         default set (7 steps)
├── questions-io.ts      import/export of questions
├── resume.ts            answers → JSON Resume
├── photo-reference.ts   portable photo reference for the pure mapping
├── session.ts           façade: loadState + re-exports
├── storage.ts           atomic reads/writes and unique paths
├── validate.ts          validation of questions and draft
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
proves that scanner path with fixtures. In addition, the scanner checks bare
empty checks (`.length === 0`, `.filter(Boolean)`), and maintains a short list
of permitted language-fact literals (`isWindows`, `isMacOs` in
`src/platform.ts`). Violations fail with file, line number and rule. The full
rules are in [conventions.md](conventions.md) and briefly in `AGENTS.md`.

`tests/boundary-scan_test.ts` also scans static imports transitively. Under
`src/application/`, imports from `src/ui*`, `deno-dom` or a DOM/framework
package, `node`/`std` filesystem or path modules, `src/env.ts`, `src/paths.ts`,
`src/platform.ts`, `src/storage.ts`, `src/store/` and `src/runtime/` are
forbidden. The application allowlist is deliberately empty. Under `src/pdf.ts`
and `src/pdf/`, `src/ui*`, `deno-dom` and DOM/framework packages are forbidden.
Type-only imports are scanned conservatively as ordinary static imports.

The Preact component tests use the patched deno-dom harness in
`tests/preact-harness.ts`. The harness supplies form-control values, event
properties, a small style object and a deterministic effect scheduler. It does
not measure layout, move real focus or model the caret; those remain browser or
native-webview evidence.

## 7. Verification

The tasks and the working method are in `README.md`. The boundary of the
automation: the tests cover the pure logic (mapping, validation, storage,
transport, PDF layout) and the conventions; the visual quality of the PDF and
real key presses are assessed manually. The smoke test via `CV_SELFTEST=1` is a
static import, so `deno desktop` includes it in the compiled runtime; broader
start-screen interaction remains manual platform evidence.

### Desktop identity

`desktop:doctor` reads configuration and available bundles, and has
`desktop-inspect.swift` examine the registered project instances through
Foundation/AppKit. A generic laufey host can also be linked to the project via
its working directory (`lsof`); WebKit helper processes are not app bundles and
are excluded. The native output is JSON; `desktop-diagnostics.ts` validates the
structure and compares the values with the central identity. Both the
**registered** bundle path and the physical path remain recorded. Resolving only
the symlink would hide the original regression. Physical paths are determined
with POSIX `realpath`: otherwise Foundation can normalise `/private/var`
differently from the executable that starts via `pwd -P`.

`desktop:check` uses `prepareLaufeyDevDir(root, cachedSource)` and the same
start-up arguments as dev. The task copies cached npm/remote/runtime files to a
temporary Deno cache, uses its own backend, output, data and export directories
and starts the real `main.ts` with HMR. This also prevents Deno's HMR output
from overwriting the existing project cache; `--output` alone is insufficient
for that. Swift checks the names and paths; the window server supplies the
number of real windows per PID. The task waits for a bounded time for a test
instance with a window. `CV_SELFTEST` is off. In `finally`, only the task's own
Deno process and apps under the unique temporary executable location are
terminated. The clean-up reads PID/executable paths via `ps`, so that a test
process that has not yet been registered with AppKit is also recognised; a
matching name alone is no reason to stop it. After confirmed shutdown, the
temporary directory is removed; if clean-up fails, it is retained and the task
fails. SIGINT/SIGTERM are also routed through this clean-up.

The reference version is in `TESTED_DENO_VERSION`; a different version warns but
is not automatically blocked. The selected backend source path is shown,
including the backend version; this is not an assumption that that backend
always belongs to a particular Deno version. Missing cache or Swift toolchain
produces an actionable error, not a hidden production build. The native tasks
require macOS; outside macOS, no native success is implied. `verify` retains its
existing permissions and does not start a GUI.

`tests/desktop-diagnostics_test.ts` covers incomplete reports, configuration
drift, no/multiple instances and false-positive process metadata. The separate
`desktop:check --negative-alias` starts a temporary variant without physical
path resolution and is expected to fail. No automatic step assesses the visible
Cmd+Tab name, Dock icons or the application menu; manual acceptance is in
[roadmap.md](roadmap.md).

## 8. Further reading

| Document                                         | Contents                                                   |
| ------------------------------------------------ | ---------------------------------------------------------- |
| [Data model](data-model.md)                      | Questions file, draft, `qid` rules, mapping to JSON Resume |
| [pwa-architecture.md](pwa-architecture.md)       | Browser/desktop runtime composition and static artefact    |
| [privacy-and-storage.md](privacy-and-storage.md) | Privacy promises and storage state machine                 |
| [pwa-contracts.md](pwa-contracts.md)             | Session, storage and runtime contracts                     |
| [pwa-verification.md](pwa-verification.md)       | Evidence and open external verification                    |
| [design.md](design.md)                           | Design and styling                                         |
| [conventions.md](conventions.md)                 | Code conventions and enforcement                           |
| `README.md`                                      | Quick start, tasks, status                                 |
| `schema.json`                                    | JSON Resume schema                                         |
