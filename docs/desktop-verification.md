# Desktop verification

_How the packaged macOS identity and the packaged wizard bundle are proven. Why
the desktop exists and how the layers fit: [architecture.md](architecture.md);
release flow: `README.md`._

## Native testing precautions

The desktop app uses `laufey_webview`, which embeds WKWebView on macOS. Verify
tab order structurally through DOM order and `tabindex` attributes. Simulated
`KeyboardEvent`s do not move real focus; verify actual keystrokes manually in
the running app.

`CV_SELFTEST=1` is statically included in the compiled desktop runtime; broader
interaction remains manual native verification. Native tasks require
macOS/Swift. Do not broaden `verify` permissions to run them. Never use
Dock/LaunchServices resets as an automatic repair or terminate user instances
during tests.

## Development identity and lifecycle

`deno task dev` starts `scripts/dev-desktop.ts`. On macOS,
`scripts/laufey-dev-backend.ts` creates the project-specific webview bundle
under `.laufey-dev/`. The required `laufey_webview.app` alias points to the
physical `CV-Maker.app`; the launcher uses `pwd -P` so macOS registers the
physical bundle identity. `LAUFEY_DEV_DIR` is an internal Deno mechanism and
must be rechecked on Deno upgrades. Other platforms use `deno desktop --hmr`
directly.

The desktop close listener first asks the webview's `cvShutdown()` hook. The
shutdown screen offers wipe-and-close, save-and-close or return; accepted close
actions save before invoking `closeApp`. A missing or unsuccessful hook or an
execution failure falls back to a localised confirmation. The `allowClose` guard
prevents a second prompt during an accepted close.

`CV_MAKER_DATA_DIR` redirects app data for tests. `CV_MAKER_EXPORT_DIR` applies
to question-file exports and test destinations, not the production CV save
dialog. Keep test data and exports separate from user instances.

## Embedded assets

Build and development compilation both include `dist/web`. Asset URLs resolve
relative to `import.meta.url`, so the same resolver reads real files during
development and the embedded virtual filesystem in a packaged binary. The
process working directory must not affect resolution.

The embedded copy is fixed at compilation. Rebuilding the wizard during a
running desktop development session requires a restart to apply it. Styles,
fonts, tokens and favicon are Vite inputs and need no separate runtime include.
A compile without the wizard bundle can leave `/` answering 503; use the
packaged proof below rather than assuming the working tree supplied the assets.
`Deno.serve` accepts `DENO_SERVE_ADDRESS` as `tcp:host:port`; the packaged
laufey runtime has the separate listen-port behaviour recorded below.

## The smoke test 🧪

`src/runtime/desktop/desktop-app.ts` statically imports the smoke test and
`main.ts` includes that composition, so `deno desktop` includes it in the
compiled runtime. It navigates the wizard to `nl-NL` before driving it because
its interaction fixtures use the Dutch labels; broader start-screen interaction
remains manual platform evidence. Close-guard regression tests cover execution
failure and an unsuccessful or absent `cvShutdown` result, so a cleanly
evaluated missing hook cannot bypass the native fallback.

## Identity checks 🖥️

`desktop:doctor` reads configuration and available bundles, and has
`desktop-inspect.swift` examine registered project instances through
Foundation/AppKit. A generic laufey host can also be linked to the project via
its working directory (`lsof`); WebKit helper processes are not app bundles and
are excluded. The native output is JSON; `desktop-diagnostics.ts` validates the
structure and compares values with the central identity. Both the **registered**
bundle path and the physical path remain recorded - resolving only the symlink
would hide the original regression. Physical paths use POSIX `realpath`:
otherwise Foundation can normalise `/private/var` differently from the
executable started via `pwd -P`.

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

## Exit codes ✅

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

## Packaged wizard proof 📦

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

## Regression tests 🔁

`tests/desktop-diagnostics_test.ts` covers incomplete reports, configuration
drift, no/multiple instances and false-positive process metadata. The separate
`desktop:check --negative-alias` starts a temporary variant without physical
path resolution and is expected to fail. `tests/desktop-branding_test.ts` pins
the dev-bundle identity: besides the process name, check `bundleURL` and the
file display name. No automatic step assesses the visible Cmd+Tab name, Dock
icons or the application menu; manual acceptance is in
[windows-verification.md](roadmap/v2/windows-verification.md).
