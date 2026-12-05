# Preact/Vite probe — D3 toolchain slice

> Status: **historical probe evidence — the cutover has landed**. This document
> records the D3 probe evidence as it was gathered: packaged-desktop proof,
> toolchain pins and honest limits of the probe era. Since the cutover the probe
> composition **is** the production wizard on `/`; the probe route,
> `CV_UI_PROBE` flag, menu item, `#probe-root` and the revision/presence
> diagnostics no longer exist. The packaged proof now lives in
> `deno task wizard:packaged` against the production route. Read
> [ui-migration.md](ui-migration.md) §17 for the cutover record and
> [architecture.md](architecture.md) for the current as-built; the sections
> below describe the probe as it was and are kept as evidence, not as a
> description of the present.

## 1. Toolchain facts

| Fact                 | Decision/evidence                                                                                                                                                       |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build runtime        | **Node.js is required to run Vite**. Node is build tooling only; it is not a browser, server or desktop-runtime requirement.                                            |
| Node used            | `v24.11.1` (`/Users/giwan/.nvm/versions/node/v24.11.1/bin/node`), already installed. Vite 8.4.0 accepts Node `^20.19.0 \|\| >=22.12.0`, so this is comfortably current. |
| npm used             | `11.21.2`, already installed.                                                                                                                                           |
| Node dependency root | `web-probe/`, deliberately separate from the Deno project root.                                                                                                         |
| npm lockfile         | `web-probe/package-lock.json` (lockfileVersion 3) owns the exact Node/Vite dependency tree.                                                                             |
| Deno lockfile        | `deno.lock` owns Deno/JSR resolution and additionally records the exact `npm:preact@10.29.8` artifact needed for TSX typechecking. It does not own the Vite tree.       |
| Deno/node_modules    | `nodeModulesDir: "none"` in `deno.json`; Deno resolves npm typecheck artifacts from its own cache, not the Node-controlled `node_modules`.                              |

Direct dependencies are exact pins, with no floating ranges:

| Package   | Version   | Published        | Why present                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------- | --------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `preact`  | `10.29.8` | 1 August 2026    | Latest stable Preact 10.x found in the npm registry; runtime and TSX types. Registry integrity: `sha512-ej2aVZ+vZ8WO7tvlQWRM9N63A0KzF9q4mWJfDUHgYaIofWY9hu74QdnQrjoPMmZi2/nZ5gN0bJCQF49xQqx09Q==`.                                                                                                                                                                                                                                                               |
| `pdf-lib` | `1.17.1`  | —                | Same pin as the Deno `npm:pdf-lib@1.17.1` import; needed since batch S1 because the probe bundle decodes imported PDFs locally through the pure `decodeCvPdf` use case — direct evidence pdf-lib runs browser-side. PDF import, preview rendering and export load through dynamic `import()` boundaries: Vite places pdf-lib in a shared lazy chunk (~422 kB) that only downloads with one of those PDF flows, while the entry chunk is ~63 kB as a consequence. |
| `vite`    | `8.4.0`   | 26 November 2026 | Newest stable Vite at least seven days old at the probe date; `8.4.1` was published on 2 December and was therefore too new. Registry integrity: `sha512-X2nUJg+9cutlz3hzqyO6p+WTwk9H257DjwAEf9EQYUFrQbDItmetadi9gYmb+l7VDy4r3VXLUnmLTwuPmzejDw==`.                                                                                                                                                                                                              |

`@preact/preset-vite` is deliberately absent. Vite 8's built-in Oxc transform
supports the automatic JSX runtime through `oxc.jsx.importSource`, so the probe
does not need the preset's Babel/prefresh dependency tree. That choice keeps the
supply chain small, but it means fast-refresh ergonomics are unproven.
`npm audit` reported zero vulnerabilities after installation; packages are
mainstream npm packages and the committed lockfile carries integrity hashes.

## 2. Probe inventory

| Path                                            | Role                                                                    |
| ----------------------------------------------- | ----------------------------------------------------------------------- |
| `web-probe/package.json`                        | Exact Node build dependencies and probe scripts                         |
| `web-probe/package-lock.json`                   | npm-owned lockfile                                                      |
| `web-probe/vite-probe.config.js`                | Vite static build, scanned by the conventions scanner                   |
| `src/ui-preact/probe.html`                      | Static probe page                                                       |
| `src/ui-preact/probe-main.tsx`                  | Composition root; controller, save port wiring and Preact mount         |
| `src/ui-preact/wizard-slice.tsx`                | Dev slice page: navigation validation plus harness readouts             |
| `src/ui-preact/wizard-shell.tsx`                | Shell ownership: rail plus the controller-selected step                 |
| `src/ui-preact/wizard-chrome.tsx`               | Step rail, progress indicator and previous/next controls                |
| `src/ui-preact/wizard-step.tsx`                 | Step header, validation notices, cards and navigation                   |
| `src/ui-preact/fields/`                         | Migrated field components, period shape logic, card shell               |
| `src/ui-preact/primitives/`                     | Typed radio/checkbox/button primitives with WKWebView tabindex          |
| `src/ui-preact/use-local-mirror.ts`             | Local-state mirror for externally changed answers                       |
| `src/ui-preact/use-session-snapshot.ts`         | Thin subscription hook; no second session store                         |
| `src/ui-preact/probe-state.ts`                  | Pure question/snapshot selectors                                        |
| `src/application/save-coordinator.ts`           | Runtime-neutral revision-debounced save coordination                    |
| `src/application/shutdown-close.ts`             | Runtime-neutral close flow: save, optional wipe, close, native fallback |
| `src/ui-preact/shutdown-screen.tsx`             | Close-intent screen with the keep/wipe choice                           |
| `src/runtime/desktop/bindings-save-port.ts`     | Narrow probe adapter over the existing `saveConcept` binding            |
| `src/runtime/desktop/bindings-shutdown-port.ts` | Narrow probe adapter over the existing `closeApp` binding               |
| `src/types/ui/`                                 | Component prop contracts (fields, wizard)                               |
| `src/constants/probe.ts`                        | Probe paths, root id and centralised Dutch copy                         |
| `src/constants/fields.ts`                       | Field copy, id prefixes, icons and year defaults                        |
| `tests/probe-state_test.ts`                     | Controller/selector behaviour                                           |
| `tests/probe-toolchain_test.ts`                 | Pin, lockfile ownership, ignore and scanner checks                      |
| `tests/preact-harness.ts`                       | deno-dom render harness for Preact components                           |
| `tests/ui-preact-fields_test.ts`                | V1 field parity proofs against the characterisation                     |
| `tests/ui-preact-choice-fields_test.ts`         | Choice field parity proofs (radio, select, rating, picklist)            |
| `tests/ui-preact-period-fields_test.ts`         | Date/period parity proofs plus mirror sync semantics                    |
| `tests/ui-preact-wizard_test.ts`                | Card shell, wizard shell, navigation and validation parity              |
| `tests/ui-preact-group-fields_test.ts`          | Group parity proofs plus wizard-slice group integration                 |
| `tests/seam-save-coordinator_test.ts`           | Debounce, empty-draft, in-flight and target-step save proofs            |
| `tests/seam-bindings-save-port_test.ts`         | Desktop binding save-port seam proof                                    |
| `tests/ui-preact-shutdown_test.ts`              | Shutdown flow, screen parity and native wiring proofs                   |

The output is `dist/web-probe/`; Vite's cache is `dist/web-probe-cache/`; all of
`dist/` remains ignored. The original 3 December slice measured `probe.html`
0.32 kB and one JavaScript asset of 21.86 kB (8.97 kB gzip as reported by Vite);
the wizard-shell build is larger and content hashes mean the file name changes
with content. The current build emits multiple assets: the entry chunk (~63 kB),
small lazy use-case chunks for import, render and export, the shared lazy
pdf-lib chunk (~422 kB), the embedded legacy stylesheet `src/ui/styles.css` (~11
kB, linked from `probe.html` through the Vite build — not rewritten, not copied)
and the favicon. `probe.html` wraps `#probe-root` in `<main id="app">` because
the shared stylesheet hangs the page layout on the `#app` selector; the probe
root keeps its own identity inside that layout shell.

## 3. What is proven

1. `deno task build:web-probe` runs Vite 8.4.0 through Node and emits static
   HTML plus a hashed JavaScript module in `dist/web-probe/`.
2. `deno task check` typechecks the `.tsx` files below `src/`; `deno fmt`,
   `deno lint` and the conventions scanner cover them. The Vite config is also
   included in the source scan.
3. The component uses `createSessionController()` from `src/application/`
   directly. No legacy `ctx`, `globalThis.cv*` registration or legacy DOM helper
   is involved.
4. The probe uses the real `defaultQuestions()` set, starts a draft on the
   Contact step and lets the controller drive every wizard step.
5. Historic D3 browser proof: `vite preview` served `/probe.html`; the HTML
   referenced the hashed asset and the asset returned HTTP 200. In a real
   browser, typing updated the visible field, revision and answer presence, and
   the field kept focus. That proof concerned the first vertical slice before
   the full shell; a fresh manual browser pass for the shell remains open.
6. Historic D3 WKWebView proof: a temporary `Deno.BrowserWindow` harness
   navigated to the probe route, dispatched a real `InputEvent` and returned the
   expected value, revision, presence and focus. The packaged proof below is the
   current automated WKWebView evidence.
7. Desktop-server integration is additive and opt-in: with `CV_UI_PROBE=1`,
   `/probe` redirects to `/probe/`, the HTML and hashed module return HTTP 200,
   and the legacy wizard still returns HTTP 200. Without the variable the probe
   route returns 404 while the wizard remains 200.
8. Packaged-desktop proof (`deno task probe:packaged`, macOS): the probe assets
   are embedded in the compiled app and served without any repository or
   working-directory dependency. The harness clones `dist/CV-Maker.app` into a
   temporary directory, renames the repo's `dist/web-probe` for the entire run,
   starts the clone with `CV_UI_PROBE=1` and observes: wizard HTTP 200, probe
   redirect 308, probe HTML 200 with `no-store`, the hashed asset HTTP 200 with
   `text/javascript`, an immutable cache header and the exact current build byte
   size. A separate WKWebView harness window then types `Verpakte probe`
   character by character through real `InputEvent` dispatches against the
   packaged server: the revision rises by exactly one per keystroke from its
   dynamically read initial value, answer presence becomes `ja` and the first
   text input keeps focus. The harness window registers the same desktop
   bindings against the isolated temporary data directory. After the final
   keystroke it keeps the window alive for one second so the 400 ms debounce can
   settle before the window closes; the check then waits for `.concept.json` and
   proves the debounced autosave really wrote `Verpakte probe` through
   `saveConcept`.

## 4. What is not proven

- **No real application-menu acceptance yet.** The hidden menu item exists only
  with `CV_UI_PROBE=1`; a person still needs to open `deno task dev` and check
  the menu navigation, focus and typing in the actual application window.
- **No real-browser `pdf-lib` proof yet.** The bundle can render, export and
  decode PDF bytes locally and the Deno integration tests exercise those paths;
  a manual offline browser pass remains open.
- **No browser storage, privacy or PWA proof.** There is no IndexedDB consent
  flow, service worker, offline proof, manifest or `/api` removal. The probe can
  write through the existing desktop `saveConcept` binding, but that is not a
  browser-storage or consent proof.
- **No full wizard parity yet.** Photo/resource lifecycle, preview, start,
  export/finish and shutdown have landed since; production cutover, browser
  storage composition and the manual native-verification pass remain open — the
  current blocker list lives in [ui-migration.md](ui-migration.md) §17.
- **No Windows/WebView2 proof.** The WKWebView evidence is macOS-only.
- **No fast-refresh decision.** Omitting `@preact/preset-vite` builds correctly,
  but developer ergonomics have not been compared.

## 5. Manual verification that remains

Browser probe:

```sh
npm --prefix web-probe ci
deno task build:web-probe
deno task preview:web-probe
```

Open `http://127.0.0.1:4173/probe.html`, type in the first text input
(`basics.name`) and confirm that the revision and answer-presence values update.
Navigate with the rail and previous/next controls; without a name forward
navigation remains possible, and returning to Contact shows the required-field
marking.

Packaged desktop probe (fully automated, requires a built app):

```sh
deno task build
deno task probe:packaged
```

Desktop development probe:

```sh
npm --prefix web-probe ci
deno task build:web-probe
CV_UI_PROBE=1 deno task dev
```

In the real application window choose **Vragen → Profielprobe**, type in the
first text input and confirm the same updates plus step navigation. Also check
real Tab behaviour and the return menu item **Terug naar de wizard**. This
manual pass remains necessary because the automated harness proves WKWebView
execution but not the visible menu or native keyboard behaviour of the real
application.

## 6. Desktop packaging facts (as built)

The first three requirements from the original probe plan are now resolved and
tested; the last three remain open decisions for the real migration:

1. **Build order — resolved.** `deno task build` and `deno task build:all` run
   `deno task build:web-probe` first and then compile. `deno task build:app`
   compiles without rebuilding Vite output for iteration.
2. **Embedding — resolved.** The compile passes `--include src/ui` and
   `--include dist/web-probe`. `deno desktop` embeds both in the binary's
   virtual filesystem, exactly like `deno compile`, preserving the repo-relative
   layout; the compile output lists `dist/web-probe/*` with its size.
   `src/probe-assets.ts` resolves
   `new URL("../dist/web-probe/",
   import.meta.url)`, which is the same
   relative path in development (real filesystem) and in the packaged app
   (embedded filesystem). No copy step, no extraction, no working-directory
   dependency. The regression test is `deno task probe:packaged`.
3. **Serving — resolved.** Probe assets are served with correct content types;
   assets below `assets/` (Vite's hashed output) are served with
   `cache-control: public, max-age=31536000, immutable`, HTML stays `no-store`.
   Three packaged-runtime facts are documented in
   [architecture.md](architecture.md) §2.7: the runtime chooses its own listen
   port and prints it as `Listening on …`, `executeJs` returns an
   `{ ok,
   value }` wrapper, and `deno desktop` without `--hmr` only compiles
   — with the default output path, so side compiles need an explicit `--output`.
4. **Opt-in mechanism in the packaged app — decided.** The probe stays behind
   `CV_UI_PROBE`. The variable is read at runtime, so it works in the packaged
   binary when launched from a shell; people who launch the app through Finder
   or the Dock never see the probe. This costs nothing in production behaviour
   and keeps the proof reproducible.
5. **Open: production route and DOM ownership boundary.** The probe's exclusive
   `#probe-root` must not become a second owner of legacy `#app`.
6. **Open: expiry of the flag.** Remove or expire the `CV_UI_PROBE` menu/route
   fallback when the real slice is integrated; do not accumulate a permanent
   hidden feature flag.
7. **Open: Windows/WebView2.** The packaged proof is macOS-only; the Windows
   packaging run and startup without a Vite dev server remain unverified.

## 7. Recommended evidence before D3 is called complete

The probe is sufficient evidence for the toolchain decision, but not for batch
migration. Recommended objective D3 completion criteria:

- one browser bundle renders and decodes a synthetic PDF locally with `pdf-lib`,
  with zero network requests and no `/api` fallback;
- ~~a packaged desktop build starts without Vite, contains the hashed assets and
  passes the same slice interaction~~ — **done on macOS**; Windows/WebView2
  remains open;
- caret position, focus and controlled-input behaviour are tested after multiple
  individual keystrokes, including non-ASCII input where relevant — partially
  covered: the packaged harness types fourteen individual `InputEvent`
  keystrokes including a non-ASCII-free sentence and verifies focus retention
  and per-keystroke revision increments; non-ASCII input and caret position
  remain open;
- structural tabindex/accessibility checks cover every interactive primitive,
  plus a manually recorded real-keyboard WKWebView pass;
- async failure, unmount and cleanup behaviour is specified for the first real
  save/render adapters before components grow;
- bundle size is recorded per build with an explicit budget/ergonomics review;
- the exact JSX development/HMR choice is revisited if the lack of
  `@preact/preset-vite` harms iteration;
- the hidden probe route/menu is either removed or given an expiry owner before
  any batch migration starts.

## 8. Component test harness (batch V1)

Parity tests render the real Preact components into a patched deno-dom document
(`tests/preact-harness.ts`) instead of using `preact-render-to-string`, because
the parity specification is behavioural: typing, digit stripping, validation
attributes and controlled-input updates require a live component instance with
events, which static string rendering cannot provide. The harness patches three
deno-dom gaps:

1. Preact creates elements through `document.createElementNS` even for HTML;
   deno-dom only implements the XHTML namespace and its elements lack the
   `value` property of form controls. The harness routes both factory methods
   through one patched implementation giving `input`/`textarea`/`select` a value
   property.
2. Preact lowercases event names only when `oninput`-style properties exist on
   the element; the harness defines those on `Element.prototype` so listeners
   register under their real event names.
3. deno-dom has no CSSOM `style` object and no SVG namespace; the harness
   supplies a plain style object per element and degrades SVG creation to plain
   elements, which suffices for structural assertions.

Known limits: `useEffect` callbacks are scheduled by Preact through a 35 ms
`setTimeout` fallback because `requestAnimationFrame` does not exist in Deno;
`flushEffects()` waits that out after the initial render, while state updates
afterwards flush within a microtask macrotask pair (`flushPreact()`). The
`hidden` property reads as an attribute in deno-dom; parity tests assert
attribute presence, which matches the observable browser semantics. No layout,
no real focus movement and no caret measurement exist in the harness — those
remain WKWebView/browser evidence.
