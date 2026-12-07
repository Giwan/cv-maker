# CV-maker

Local-first application in which a client composes a CV in a short wizard and
exports it as a PDF. The same Preact/TypeScript wizard runs as a static
browser/PWA and as a desktop app on Windows and macOS. The desktop shell uses
[`deno desktop`](https://docs.deno.com/runtime/desktop/) (Deno ≥ 2.9); the
wizard and question editor are bundled with Vite. The shared PDF code imports
`pdf-lib`; the application bundle itself is built with its own pinned npm
dependencies in `web/`.

The CV follows the [JSON Resume](https://jsonresume.org/schema) schema
(`schema.json`), so the export is also usable outside this app.

## Status

| Milestone | Subject                                          | Status |
| --------- | ------------------------------------------------ | ------ |
| 1         | Basic form + desktop shell                       | ✅     |
| 2         | Wizard with steps, autosave, resuming            | ✅     |
| 3         | PDF template + preview + export                  | ✅     |
| 4         | Question management (import/export, `qid` reuse) | ✅     |
| 5         | Cross-compile Windows/macOS + release packaging  | ✅     |

The functional scope of the pilot and the repository part of the browser/PWA
roadmap has been built and locally verified. What remains open is owner-only or
external evidence: real deployment and devices, Windows/WebView2 hardware,
signing/notarisation, publication and the manual native UX pass.

## Browser and PWA release

The static browser/PWA release exists alongside the desktop app. Repository
implementation is complete and locally verified: **554 tests** pass through
`deno task verify`, `deno task pwa:check` validates the static app artefact at
root and project-subpath locations, and `deno task pages:check` validates the
combined public-site/app artefact. The Preact wizard is the production truth on
`/`; `/beheer` is the Preact question editor in the same bundle for the desktop
runtime. In a plain browser that editor deliberately shows an unavailable state
because there are no question-file bindings.

The browser runtime renders previews and PDFs locally and never calls `/api`.
Drafts are temporary by default; the client can explicitly store them in
IndexedDB on the device, resume them and withdraw that choice again. One active
writing session per origin is coordinated through a Web Lock plus
BroadcastChannel takeover messages: a second tab can take over or browse stored
drafts read-only, while the losing tab becomes read-only/warned. The static
browser bundle carries a web-app manifest, install icons and a generated
precaching service worker with a user-controlled update notice that flushes
pending saves before activation.

The public information site is implemented as static, scriptless Dutch HTML
under `site/`; `dist/pages` places the information site at `/` and the app under
`/app/`. Desktop export uses native save dialogs; browser export uses the save
picker where available and an honest blob download elsewhere. Release packaging
produces platform metadata and SHA-256 checksums, and least-privilege GitHub
workflows for Pages validation/deployment and desktop release assembly exist.
They have not yet run in GitHub Actions. Public deployment and real-device
evidence remain owner-only release steps.

The current documents are:

- [docs/pwa-architecture.md](docs/pwa-architecture.md) — browser/desktop runtime
  architecture
- [docs/privacy-and-storage.md](docs/privacy-and-storage.md) — privacy promises
  and storage state machine
- [docs/pwa-contracts.md](docs/pwa-contracts.md) — session, storage and runtime
  contracts
- [docs/pwa-verification.md](docs/pwa-verification.md) — evidence per privacy
  and release claim
- [docs/public-site.md](docs/public-site.md) — public information site
- [docs/distribution.md](docs/distribution.md) — GitHub Pages and desktop
  releases

## Quick start

```sh
deno task dev        # compiles with HMR, opens the window, hot-swaps on save
```

On macOS the dev task creates a project-specific copy of the laufey host in
`.laufey-dev/webview/build/CV-Maker.app`. The real bundle folder must also be
named this way: changing only the process name and `Info.plist` left the macOS
display name on `laufey_webview`. Deno's mandatory `laufey_webview.app` path is
therefore a symbolic link; the launcher starts via the physical `CV-Maker.app`
path. The folder is ignored and is prepared again on every dev start. Close an
already running app before restarting. The bundle display name is verified
programmatically; the visible Cmd+Tab name requires manual verification.

Two pitfalls in Deno 2.9:

- **`deno desktop main.ts` only compiles** and does not open a window. You then
  start the window with `open "dist/CV-Maker.app"` (macOS) or by starting the
  binary in `dist/` (Windows).
- The app needs `--allow-read --allow-write --allow-env` plus scoped
  `--allow-run=osascript,powershell.exe` for the native save dialog. These are
  in the tasks in `deno.json`; for a custom build you must pass them yourself.

For wizard development in a plain browser (without a desktop window). The wizard
renders photo previews and PDFs locally in browser memory and never calls
`/api`; the server only needs to serve the static assets. Drafts stay temporary
unless the client explicitly chooses **Bewaar op dit apparaat**:

```sh
deno task dev:web    # → http://127.0.0.1:8000
```

## Questions and answers

The default set has seven steps: **Contactgegevens**, **Profiel**,
**Werkervaring**, **Opleiding**, **Vaardigheden en talen**, **Certificaten** and
**Afronden**. Every question has a stable `qid`; groups (work experience,
education, languages, certificates) are repeatable. Group cards use the full
wizard width so their nested fields have enough room; narrow screens collapse to
one column.

When the questions file changes, answers to existing `qid`s are preserved;
answers to removed questions are not erased, new questions start empty.

Question types: `text`, `textarea`, `radio`, `select`, `year`, `date`,
`picklist`, `period`, `photo`, `rating` and `group`. Skills are a free text
field (one skill per line, no pick list); only languages get a rating with level
dots. Education only asks for institution, course of study, diploma (yes/no) and
graduation year; the graduation year and the certificate year are text fields
with a digit mask (four digits). Work periods use real date pickers. The contact
step also asks about a driving licence: first yes/no, then free text for the
category and the country of issue.

## PDF

The template follows `docs/voorbeeld-sjabloon-cv.jpg`: dark header band with
name and job title, round photo top left, two columns (left: contact, skills,
languages and certificates; right: profile, work experience and education).
Section headings have no bullet; only the content (tasks, skills) keeps bullets.

The preview in the wizard is a **real PDF**, generated by the same code as the
export. The client only adjusts content (shortening text, removing items,
switching off a section) and chooses whether it becomes one or multiple pages.
One page is ideal; multiple pages are allowed. File name:
`CV - <naam> - <yyyy-mm-dd HHmm>.pdf`. On desktop the app asks the native save
dialog, starting in the OS Downloads folder; the chosen file is written only
after confirmation, and cancellation writes nothing. Chromium browsers use the
save picker with Downloads as the starting location where available; other
browser downloads follow the browser's own download folder and duplicate-name
handling.

Finishing is deliberately separate from export. **Afronden en gegevens wissen**
is enabled only after a successful export of the current draft and then asks for
explicit confirmation; changing the content afterwards requires a fresh export.
Finishing itself never saves another PDF.

Every PDF carries the entered data along as embedded attachments: the draft as
`cv-data.json` and — if present — the photo as `cv-foto`. On the start screen
the client can reopen such a PDF (**Bestaande cv openen**) to continue editing;
answers and photo are then restored. An unknown question-set reference first
requires an explicit choice; a different version of the current set opens with
an informative notice. The start screen also shows any local draft and the
option to start over.

Creating a sample PDF with dummy text:

```sh
deno task sample     # → sample.pdf in the project folder
```

## Tasks

| Task                        | Does                                                |
| --------------------------- | --------------------------------------------------- |
| `deno task dev`             | Desktop app with HMR                                |
| `deno task dev:web`         | Browser dev mode                                    |
| `deno task desktop:doctor`  | Read-only diagnosis of desktop identity on macOS    |
| `deno task desktop:check`   | Isolated macOS startup check with temporary window  |
| `deno task build`           | Desktop build for the current platform              |
| `deno task build:all`       | Cross-compile to all targets                        |
| `deno task build:web`       | Build the Preact wizard bundle with Vite            |
| `deno task preview:web`     | Serve the built wizard bundle in a plain browser    |
| `deno task pwa:check`       | Validate the static PWA artefact at root/subpath    |
| `deno task site:build`      | Build the static public information site            |
| `deno task pages:build`     | Combine site and app in `dist/pages` with checksums |
| `deno task pages:check`     | Validate and serve-test the combined Pages artefact |
| `deno task wizard:packaged` | Packaged-app wizard proof on macOS (needs a build)  |
| `deno task test`            | `deno test` (domain, UI, storage, PWA, release)     |
| `deno task check`           | `deno check` on `main.ts`, `src`, scripts, tests    |
| `deno task lint`            | `deno lint`                                         |
| `deno task fmt`             | `deno fmt`                                          |
| `deno task verify`          | fmt-check + lint + check + test in one go           |
| `deno task sample`          | Sample PDF with dummy text                          |

## Verification

```sh
deno task verify
```

The conventions check is part of the test task; the rules and their enforcement
are in [docs/conventions.md](docs/conventions.md) and [AGENTS.md](AGENTS.md).
The check task includes the `.tsx` wizard files below `src/`; `deno.json`
selects the automatic JSX runtime with `preact` as the import source. The exact
Node/Vite/Preact pins are in `web/package.json` and `web/package-lock.json`;
`web/vite.config.js` is covered by the same source scan.

### Desktop identity on macOS

```sh
deno task desktop:doctor   # investigate; changes or starts nothing
deno task desktop:check    # explicitly open a temporary desktop window
```

`desktop:doctor` compares the configuration, present dev/production bundles and
all found project instances. Per value it shows the expected and actual name:
registered bundle path, physical path, executable, plist, process display name
and macOS file display name. It searches on project paths, not only on the
expected app name; generic laufey hosts are also recognised via their working
directory. Missing bundles are reported as **not verified** and are not built.
Exit code 0 means configuration and found bundles are correct and at least one
active project instance is correct. Exit code 1 means a deviation, inspection
error or no active instance: then start `deno task dev` and repeat the
diagnosis. A deviating Deno version only gives a warning; the tested reference
is in `src/constants/app.ts` (currently 2.9.8). The backend source path also
shows the backend version for a next preparation, not necessarily that of an
already running process.

Both commands require macOS and Swift via Xcode Command Line Tools for native
inspection. No Accessibility access is needed. On other platforms the native
check is explicitly reported as unsupported with exit code 1; doctor does verify
the shared configuration there first.

`desktop:check` starts the real `main.ts` via the same HMR arguments and
launcher as `dev`, with a unique temporary backend, Deno cache, output and
data/export folder. The existing npm/remote/runtime cache is copied (as an APFS
clone where possible), so existing builds and app data remain untouched. If the
backend or a dependency is missing from the cache, run `deno task dev` first.
There is no hidden production build as preparation. The check waits with a
bounded timeout for a registered test instance with a real window and verifies
the names and paths. On success the exit code is 0; on deviation, timeout or
interruption 1. Only its own test processes and temporary files are cleaned up;
if safe cleanup fails, an error follows and the temporary folder is preserved.

To deliberately reintroduce the original alias error in a temporary test
backend:

```sh
deno task desktop:check --negative-alias  # should end with deviations/exit code 1
```

For desktop, launcher, branding or Deno updates: run `verify` and
`desktop:check`, and use `desktop:doctor` for unexpected names. `verify` remains
fast, platform-independent and without GUI or extra subprocess rights. **Check
Cmd+Tab, Dock name/icon, application menu and quitting manually**, separately
for dev and `dist/CV-Maker.app`. Metadata and a created window are no proof of
the visible name. The acceptance script is in
[docs/roadmap.md](docs/roadmap.md).

The smoke test through the real webview is statically included in development
and compiled desktop builds:

```sh
CV_SELFTEST=1 deno task dev
```

The test fills in a name, walks to the preview and checks the closing screen. It
then only cleans up its own draft; existing work remains in place. For CI a
temporary data folder is cleaner:

```sh
CV_MAKER_DATA_DIR=/tmp/cv-selftest CV_MAKER_EXPORT_DIR=/tmp/cv-selftest-export \
  CV_SELFTEST=1 deno task dev
```

## Cross-compiling

Backends are downloaded automatically per target and SHA-256-verified; no
platform toolchain is needed.

```sh
deno task build:all        # all targets

# or per target, with the same permissions as the tasks — run
# `deno task build:web` first so dist/web is fresh:
deno desktop --target aarch64-apple-darwin \
  --allow-read --allow-write --allow-env \
  --allow-run=osascript,powershell.exe --include dist/web main.ts
deno desktop --target x86_64-pc-windows-msvc \
  --allow-read --allow-write --allow-env \
  --allow-run=osascript,powershell.exe --include dist/web main.ts
```

The output path is in `deno.json` (`desktop.output`). The app icons are there
too: `assets/icons/app.png` for macOS and `assets/icons/app.ico` for Windows.
The vector source is `src/ui/favicon.svg`; the rendered icons are checked in, so
a build needs no extra image-editing tool. A `.dmg` must be built on macOS
(`hdiutil`); an unsigned downloaded macOS app is blocked by Gatekeeper — zip
plus instructions, or arrange notarisation.

After a host-platform build, `deno task release:package` creates versioned zip
and (on macOS) dmg artefacts plus platform metadata and checksums in
`dist/release`. The GitHub release workflow assembles the platform artefacts and
holds publication behind the `release-publication` environment; it has not yet
run in GitHub Actions.

## Open points

Repository implementation is complete. The remaining items are owner-only or
external evidence, not hidden implementation tasks:

- **Real GitHub Pages deployment.** Custom domain/DNS, HTTPS setting, real
  response headers, deployment, update and rollback evidence.
- **Real-device browser/PWA matrix.** Installation, offline/restart/update and
  storage behaviour on the intended Chrome/Edge/Firefox/Safari/Android/iOS
  matrix.
- **Windows/WebView2 hardware verification.** Preview rendering, native save
  dialog, app-data paths, text scaling, window identity and close behaviour on
  real Windows hardware.
- **macOS/Windows native UX acceptance.** Cmd+Tab/Dock/application menu/quit on
  macOS, taskbar/Alt+Tab/window behaviour on Windows, and the manual acceptance
  script in [docs/roadmap.md](docs/roadmap.md).
- **Signing and notarisation.** Platform identities, certificates, secrets,
  Gatekeeper/SmartScreen evidence and the unsigned-build warnings.
- **Actual publication.** Running the protected GitHub workflows, publishing
  GitHub Releases, activating public URLs, appointing reviewers and recording
  the final reporting channel.

Future product ideas — DOCX export, multiple templates and central question
management — are in [docs/roadmap.md](docs/roadmap.md#still-to-do); they are not
release-1 blockers.

## Documentation

| Document                      | Content                                      |
| ----------------------------- | -------------------------------------------- |
| `docs/architecture.md`        | layers, transports, data flow                |
| `docs/roadmap.md`             | progress and follow-up roadmap               |
| `docs/data-model.md`          | files, `qid`s, mapping                       |
| `docs/design.md`              | design and styling                           |
| `docs/pwa-architecture.md`    | browser/desktop runtime architecture         |
| `docs/privacy-and-storage.md` | privacy and storage contract                 |
| `docs/pwa-contracts.md`       | session/runtime contracts                    |
| `docs/pwa-verification.md`    | evidence per claim and open release evidence |
| `docs/public-site.md`         | public-site requirements/status              |
| `docs/distribution.md`        | Pages/release requirements/status            |
| `docs/conventions.md`         | code conventions and enforcement             |
| `CHANGELOG.md`                | history of changes                           |
| `schema.json`                 | JSON Resume schema                           |
