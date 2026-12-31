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

The functional scope is built and locally verified; what remains is owner-only
release evidence. Progress, acceptance criteria and future plans live in
[docs/roadmap-planning.md](docs/roadmap-planning.md).

## Quick start 🚀

```sh
deno task dev        # desktop app with HMR, hot-swaps on save
deno task dev:web    # wizard in a plain browser → http://127.0.0.1:8000
```

Both build the wizard bundle first. `dev` opens the desktop window - close a
running instance first. `dev:web` serves the same bundle without desktop
bindings. Internals and pitfalls: [docs/architecture.md](docs/architecture.md).

## What it does ✅

- Seven-step wizard in British English or Dutch (one-tap switcher in the topbar;
  the PDF follows the same language): contact, profile, work experience,
  education, skills and languages, certificates, finishing. Groups are
  repeatable; answers survive question-set updates and language switches by
  stable `qid`.
- The preview is a real PDF from the same code as the export, shown in a live
  preview rail while filling in the steps. Every PDF embeds the draft; photo
  inclusion follows the Contact visibility choice. Reopening one on the start
  screen restores the answers.
- The PDF comes in nine template variants, picked on a template page from the
  sidebar footer; the choice travels inside the draft and the exported PDF.
- Errors, validation feedback, native menus, save dialogs and shell fallback
  text follow the active interface language instead of exposing fixed Dutch
  fallback text.
- Browser drafts are temporary by default; remembering on the device is an
  explicit opt-in per draft. Finishing is deliberately separate from export:
  enabled only after a successful export, confirms explicitly, then erases the
  draft.
- PWA updates are user-controlled: the dismissible notice offers an immediate
  PDF save and asks explicitly before a refresh that can lose unexported
  answers.
- One bundle serves both runtimes: the wizard on `/`, the question editor on
  `/beheer` (desktop only, it needs file bindings).
- The public information site is static and bilingual: British English at the
  root, Dutch under `/nl/`, with language-aware links into the app.

Depth: [docs/data-model.md](docs/data-model.md),
[docs/design.md](docs/design.md),
[docs/privacy-and-storage.md](docs/privacy-and-storage.md).

## Tasks 🛠️

Daily work needs three tasks; the rest are pipeline stages for site, desktop and
release work.

| Task                | Does                                         |
| ------------------- | -------------------------------------------- |
| `deno task dev`     | Desktop app with HMR                         |
| `deno task dev:web` | Wizard in a plain browser → `localhost:8000` |
| `deno task verify`  | fmt-check + lint + check + test in one go    |

Site and Pages artefact:

| Task                    | Does                                                   |
| ----------------------- | ------------------------------------------------------ |
| `deno task site:serve`  | Build, serve and rebuild on change at `localhost:8001` |
| `deno task site:build`  | Build the static public information site               |
| `deno task pages:serve` | Build and serve the Pages artefact at `localhost:8002` |
| `deno task pages:build` | Combine site and app in `dist/pages` with checksums    |
| `deno task pages:check` | Validate and serve-test the combined Pages artefact    |

Desktop:

| Task                        | Does                                               |
| --------------------------- | -------------------------------------------------- |
| `deno task desktop:doctor`  | Read-only diagnosis of desktop identity on macOS   |
| `deno task desktop:check`   | Isolated macOS startup check with temporary window |
| `deno task build`           | Desktop build for the current platform             |
| `deno task build:all`       | Cross-compile to all targets                       |
| `deno task wizard:packaged` | Packaged-app wizard proof on macOS (needs a build) |

Web bundle, release and checks:

| Task                         | Does                                                      |
| ---------------------------- | --------------------------------------------------------- |
| `deno task build:web`        | Build the Preact wizard bundle with Vite                  |
| `deno task pwa:check`        | Validate the static PWA artefact at root/subpath          |
| `deno task release:package`  | Versioned zip/dmg plus checksums in `dist/release`        |
| `deno task release:assemble` | Combine release inputs into the publish artefact          |
| `deno task test`             | `deno test` (domain, UI, storage, PWA, release)           |
| `deno task i18n:check`       | Read-only locale dictionary/question parity check         |
| `deno task i18n:stub`        | Write a translation review stub file                      |
| `deno task text:check`       | Read-only readability budget report over user-facing text |
| `deno task check`            | `deno check` on `main.ts`, `src`, scripts, tests          |
| `deno task lint`             | `deno lint`                                               |
| `deno task fmt`              | `deno fmt`                                                |
| `deno task sample`           | Sample PDF with dummy text                                |

## Verification 🧪

```sh
deno task verify
```

Start features and fixes with the
[documentation-first gate](docs/conventions.md#documentation-first-gate), then
follow [TDD](docs/conventions.md#test-driven-development). `deno task verify`
checks formatting, lint, types and tests, including the
[conventions scan](docs/conventions.md). Review
[component composition](docs/conventions.md#component-composition) and
[technical literals](docs/conventions.md#technical-literals-have-one-owner)
manually. Toolchain pins live in `web/package.json` and `web/package-lock.json`.

### Desktop identity on macOS 🖥️

```sh
deno task desktop:doctor   # read-only diagnosis
deno task desktop:check    # isolated startup check with temporary window
```

Semantics and exit codes: `docs/desktop-verification.md`. Smoke test through the
real webview: `CV_SELFTEST=1 deno task dev` - for CI, point `CV_MAKER_DATA_DIR`
and `CV_MAKER_EXPORT_DIR` at a temporary folder.

## Cross-compiling 📦

```sh
deno task build:all        # all targets; backends downloaded and SHA-256-verified
deno task release:package  # versioned zip/dmg plus checksums in dist/release
```

Targets, manual per-target builds, permissions and platform acceptance:
[docs/distribution.md](docs/distribution.md).

## Documentation 📖

| Document                             | Content                                          |
| ------------------------------------ | ------------------------------------------------ |
| `PRODUCT.md`                         | product truth and constraints                    |
| `docs/architecture.md`               | runtime compositions and dependency boundaries   |
| `docs/roadmap-planning.md`           | progress and follow-up roadmap                   |
| `docs/roadmap/`                      | completed overview and per-item detail files     |
| `docs/data-model.md`                 | files, `qid`s, mapping                           |
| `docs/design.md`                     | visual intent, wizard behaviour and PDF design   |
| `docs/pwa-architecture.md`           | browser constraints and recorded decisions       |
| `docs/privacy-and-storage.md`        | privacy policy and storage state machine         |
| `docs/pwa-contracts.md`              | session and runtime behavioural contracts        |
| `docs/pwa-verification.md`           | evidence coverage, history and release gaps      |
| `docs/desktop-verification.md`       | native procedures and packaged proof             |
| `docs/public-site.md`                | editorial design and site content requirements   |
| `docs/distribution.md`               | hosting, workers, packaging and publication      |
| `docs/institutional-distribution.md` | institutional distribution exploration           |
| `docs/localisation.md`               | translation maintenance and accepted plan        |
| `docs/conventions.md`                | documentation-first workflow, TDD and code rules |
| `CHANGELOG.md`                       | history of changes                               |
| `schema.json`                        | JSON Resume schema                               |
