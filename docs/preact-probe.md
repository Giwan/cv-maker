# Preact/Vite probe — D3 toolchain slice

> Status: **probe evidence, 3 December 2026**. This is not the migrated wizard,
> not a PWA and not production desktop packaging. The legacy wizard remains the
> production truth.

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

| Package  | Version   | Published        | Why present                                                                                                                                                                                                                                         |
| -------- | --------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `preact` | `10.29.8` | 1 August 2026    | Latest stable Preact 10.x found in the npm registry; runtime and TSX types. Registry integrity: `sha512-ej2aVZ+vZ8WO7tvlQWRM9N63A0KzF9q4mWJfDUHgYaIofWY9hu74QdnQrjoPMmZi2/nZ5gN0bJCQF49xQqx09Q==`.                                                  |
| `vite`   | `8.4.0`   | 26 November 2026 | Newest stable Vite at least seven days old at the probe date; `8.4.1` was published on 2 December and was therefore too new. Registry integrity: `sha512-X2nUJg+9cutlz3hzqyO6p+WTwk9H257DjwAEf9EQYUFrQbDItmetadi9gYmb+l7VDy4r3VXLUnmLTwuPmzejDw==`. |

`@preact/preset-vite` is deliberately absent. Vite 8's built-in Oxc transform
supports the automatic JSX runtime through `oxc.jsx.importSource`, so the probe
does not need the preset's Babel/prefresh dependency tree. That choice keeps the
supply chain small, but it means fast-refresh ergonomics are unproven.
`npm audit` reported zero vulnerabilities after installation; packages are
mainstream npm packages and the committed lockfile carries integrity hashes.

## 2. Probe inventory

| Path                                    | Role                                                       |
| --------------------------------------- | ---------------------------------------------------------- |
| `web-probe/package.json`                | Exact Node build dependencies and probe scripts            |
| `web-probe/package-lock.json`           | npm-owned lockfile                                         |
| `web-probe/vite-probe.config.js`        | Vite static build, scanned by the conventions scanner      |
| `src/ui-preact/probe.html`              | Static probe page                                          |
| `src/ui-preact/probe-main.tsx`          | Composition root; creates the controller and mounts Preact |
| `src/ui-preact/session-probe.tsx`       | Small probe component tree                                 |
| `src/ui-preact/summary-field.tsx`       | One controlled textarea for `basics.summary`               |
| `src/ui-preact/use-session-snapshot.ts` | Thin subscription hook; no second session store            |
| `src/ui-preact/probe-state.ts`          | Pure question/snapshot selectors                           |
| `src/types/ui-probe.ts`                 | Component prop contracts                                   |
| `src/constants/probe.ts`                | Probe paths, root id and centralised Dutch copy            |
| `tests/probe-state_test.ts`             | Controller/selector behaviour                              |
| `tests/probe-toolchain_test.ts`         | Pin, lockfile ownership, ignore and scanner checks         |

The output is `dist/web-probe/`; Vite's cache is `dist/web-probe-cache/`; all of
`dist/` remains ignored. The measured production build on 3 December was
`probe.html` 0.32 kB and one JavaScript asset of 21.86 kB (8.97 kB gzip as
reported by Vite). Content hashes mean the file name changes with content.

## 3. What is proven

1. `deno task build:web-probe` runs Vite 8.4.0 through Node and emits static
   HTML plus a hashed JavaScript module in `dist/web-probe/`.
2. `deno task check` typechecks the `.tsx` files below `src/`; `deno fmt`,
   `deno lint` and the conventions scanner cover them. The Vite config is also
   included in the source scan.
3. The component uses `createSessionController()` from `src/application/`
   directly. No legacy `ctx`, `globalThis.cv*` registration or legacy DOM helper
   is involved.
4. The probe uses the real `basics.summary` question from `defaultQuestions()`,
   starts a draft and moves the controller to the real Profile step.
5. Browser proof: `vite preview` served `/probe.html`; the HTML referenced the
   hashed asset and the asset returned HTTP 200 with 21,864 bytes. In a real
   browser, typing `Ik scherp graag teksten aan.` updated the visible textarea,
   revision `2` became `3`, and answer presence changed from `nee` to `ja`. The
   textarea remained active with the caret at position 28 after the update.
6. WKWebView proof: a temporary `Deno.BrowserWindow` harness navigated to the
   probe route, dispatched a real `InputEvent` inside WKWebView and returned
   `{"ok":true,"state":{"title":"Profielprobe","value":"WKWebView probe","revision":"3","presence":"ja"}}`.
7. Desktop-server integration is additive and opt-in: with `CV_UI_PROBE=1`,
   `/probe` redirects to `/probe/`, the HTML and hashed module return HTTP 200,
   and the legacy wizard still returns HTTP 200. Without the variable the probe
   route returns 404 while the wizard remains 200.

## 4. What is not proven

- **No packaged desktop asset proof.** The probe route reads
  `Deno.cwd()/dist/web-probe`; this is suitable only for development from the
  repository. It does not prove `--include`, a compiled application or a
  repo-less machine.
- **No real application-menu acceptance yet.** The hidden menu item exists only
  with `CV_UI_PROBE=1`; a person still needs to open `deno task dev` and check
  the menu navigation, focus and typing in the actual application window.
- **No `pdf-lib` browser proof.** The bundle does not render or decode PDF bytes
  locally.
- **No storage, privacy or PWA proof.** There is no IndexedDB consent flow,
  service worker, offline proof, manifest or `/api` removal.
- **No wizard parity.** There is no wizard chrome, validation presentation, save
  coordinator, error path, photo/resource lifecycle or styling fidelity.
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

Open `http://127.0.0.1:4173/probe.html`, type in the textarea and confirm that
the revision and answer-presence values update.

Desktop development probe:

```sh
npm --prefix web-probe ci
deno task build:web-probe
CV_UI_PROBE=1 deno task dev
```

In the real application window choose **Vragen → Profielprobe**, type in the
textarea and confirm the same updates. Also check real Tab behaviour and the
return menu item **Terug naar de wizard**. This manual pass remains necessary
because the automated harness proves WKWebView execution but not the visible
menu or native keyboard behaviour of the real application.

## 6. Real desktop packaging requirements

Before a Preact slice may become part of the desktop wizard, packaging needs a
deliberate replacement for the probe-only `Deno.cwd()` read:

1. Make the build order explicit: the Vite output exists before `deno desktop`
   compiles the app.
2. Embed or copy the versioned static assets at a tested location. If the output
   stays in `dist/web-probe`, the desktop compile must intentionally include it;
   alternatively the build can copy immutable assets into a source-side asset
   directory. The choice needs one owner and a regression test.
3. Serve embedded assets independently of the process working directory, with
   correct content types and cache policy. Hashed assets may be immutable; HTML
   must stay fresh.
4. Decide the production route and DOM ownership boundary. The probe's exclusive
   `#probe-root` must not become a second owner of legacy `#app`.
5. Remove or expire the `CV_UI_PROBE` menu/route fallback when the real slice is
   integrated; do not accumulate a permanent hidden feature flag.
6. Re-run desktop packaging on macOS and Windows and verify startup without a
   Vite dev server.

## 7. Recommended evidence before D3 is called complete

The probe is sufficient evidence for the toolchain decision, but not for batch
migration. Recommended objective D3 completion criteria:

- one browser bundle renders and decodes a synthetic PDF locally with `pdf-lib`,
  with zero network requests and no `/api` fallback;
- a packaged desktop build starts without Vite, contains the hashed assets and
  passes the same slice interaction on macOS and Windows/WebView2;
- caret position, focus and controlled-input behaviour are tested after multiple
  individual keystrokes, including non-ASCII input where relevant;
- structural tabindex/accessibility checks cover every interactive primitive,
  plus a manually recorded real-keyboard WKWebView pass;
- async failure, unmount and cleanup behaviour is specified for the first real
  save/render adapters before components grow;
- bundle size is recorded per build with an explicit budget/ergonomics review;
- the exact JSX development/HMR choice is revisited if the lack of
  `@preact/preset-vite` harms iteration;
- the hidden probe route/menu is either removed or given an expiry owner before
  any batch migration starts.
