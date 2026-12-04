# PWA architecture — design for phase 0

> 🚧 **Status: target design; the desktop wizard has migrated, the browser
> composition has not.** `src/ui-preact/` is the production desktop wizard since
> the cutover (ui-migration §17). The runtime composition, storage adapters, PWA
> and production packaging described here do **not** exist yet. The as-built
> present is described in [architecture.md](architecture.md); historical probe
> evidence is in [preact-probe.md](preact-probe.md).

Legend: 🎯 goal · ✅ decided · ❓ open decision · ⚠️ caveat/honest limit · 🚧
not built yet · 🔒 privacy · 📦 distribution · 🧪 verification · 🧩 architecture

Privacy promises, the storage state machine, DTOs, actions and error semantics
are specified in [docs/privacy-and-storage.md](privacy-and-storage.md) and
[docs/pwa-contracts.md](pwa-contracts.md) — those are the source of truth; this
document only places and enforces them architecturally.

## 1. Goal and scope 🎯

One shared CV application in two runtimes: a static browser/PWA release on a
dedicated custom domain, and the existing desktop app on macOS and Windows. The
PDF remains the portable bridge. No session synchronisation, no account, no
backend processing CV answers, photos or PDF content.

Out of scope: organisation portal with authentication, DOCX export, extra
templates, cloud storage, telemetry, PDF-renderer replacement, wizard redesign.

## 2. Three surfaces 🧩

```mermaid
flowchart TD
    site["Public information site<br/>static, no session requirements"]
    portal["Future organisation portal<br/>requirements later — deferred"]
    app["Shared CV app — browser/PWA + desktop"]
    browser["Browser composition:<br/>local modules, download, browser storage"]
    desktop["Desktop composition:<br/>bindings, local files, native lifecycle"]
    site -->|links to the app only| app
    portal -.->|no release dependency| app
    app --> browser
    app --> desktop
```

| Surface                    | Responsibility                                                                                                                                                                      | Boundary                                                                                                                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shared CV app              | Wizard, preview, PDF generation and import, deliberate choice of temporary or remembered draft storage. Same wizard components and controller in browser and in WKWebView/WebView2. | No separate browser/desktop wizards. Production browser uses local functions and bytes; `POST /api` from `main.ts` is a legacy dev transport, never a production fallback.  |
| Public information site    | Explains the tool, privacy boundaries, download verification, enterprise status. Static, own build boundary and output.                                                             | May share small metadata and visual tokens; never session state, photo storage or wizard bundle. Linking to the app shares no data: no shared login, no CV content in URLs. |
| Future organisation portal | Requirements and boundaries only; deferred.                                                                                                                                         | App and site must not depend on it; release 1 must not block on it.                                                                                                         |

## 3. Target composition of the CV app 🧩

```mermaid
flowchart TD
    ui["src/ui-preact/<br/>components, screens, hooks"]
    app["src/application/<br/>session controller, use cases,<br/>snapshots, actions, save coordination"]
    domain["shared domain<br/>questions, validation, mapping,<br/>PDF bytes, PDF envelope, schemas"]
    rtb["src/runtime/browser/<br/>storage, download, lifecycle,<br/>no network API"]
    rtd["src/runtime/desktop/<br/>bindings, file storage,<br/>native lifecycle and menu"]
    ui -->|props and UI events| app
    app -->|typed contracts| domain
    domain -->|runtime ports| rtb
    domain -->|runtime ports| rtd
```

Names were D0 design proposals (D0-14); `src/application/` and `src/ui-preact/`
have since landed on desktop, the runtime compositions have not. The question
editor in `src/ui/` stays legacy for now; the wizard itself has migrated to
`src/ui-preact/` and the legacy wizard renderer is removed, so no second full
wizard is maintained in parallel.

## 4. Proposed folder responsibilities

| Proposed path                              | Responsibility                                                                                                 | Explicit boundary                                                    |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `src/application/`                         | Framework-independent session controller, snapshots, actions, draft creation, validation and save coordination | No DOM, Preact, `Deno`, filesystem or browser-storage implementation |
| `src/ui-preact/`                           | Preact shell, screens, components, thin hooks                                                                  | No direct file or IndexedDB details; limited props and actions       |
| `src/runtime/browser/`                     | Browser composition, storage adapter, downloads, lifecycle                                                     | No desktop bindings, no `/api` production path                       |
| `src/runtime/desktop/`                     | Desktop composition, binding/file adapters, native lifecycle                                                   | No browser-download or service-worker logic                          |
| `src/pdf/`, `src/pdf.ts`                   | Existing PDF engine and layout                                                                                 | No framework or UI import; renderer preserved                        |
| `src/types/` / `src/constants/`            | All loose types; comparable values                                                                             | No implementation code; no per-runtime copies                        |
| `site/`                                    | Separate public information site                                                                               | No CV session, photo storage or wizard bundle                        |
| `dist/web/` · `dist/site/` · `dist/pages/` | App output · site output · optional assembled Pages artifact                                                   | Outputs never overwrite each other; `dist/pages/` is assembly only   |

One integration owner confirms exact names before implementation packages are
divided.

## 5. Testable dependency rules 🧪

Every rule must be checkable by import scan, typecheck, fixture test or scripted
build. Except for the phase-2 preparation noted below, these are design
requirements, not existing tests.

| Rule                                                                                                    | Test                                                                                                                               |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Domain, PDF, mapping and validation code imports no DOM, Preact, `Deno` filesystem or network storage.  | Transitive import scan over `src/pdf/`, `src/resume.ts`, `src/validate.ts` and new application modules fails on a platform import. |
| `src/application/` has no components, DOM references, blob URLs or framework hooks.                     | Typecheck plus source scan for DOM/Preact imports.                                                                                 |
| UI components receive small props and named actions; no new broad everything-object like today's `ctx`. | Contract types in `src/types/`; compile-time props, no `typeof ctx` pass-through.                                                  |
| The controller is the single source of session truth; component state holds only local UI details.      | Behaviour tests for late saves, unmounts, double submits; no second persistent store.                                              |
| Production browser uses local functions, no `/api` fallback.                                            | Build scan plus offline network test: fill in, render and download a dummy draft without any POST.                                 |
| Desktop bindings are a separate transport behind a runtime port.                                        | Same use cases run in browser and desktop fixtures; only the adapter differs.                                                      |
| `main.ts` is not a browser entrypoint.                                                                  | Browser build contains neither `main.ts` nor `Deno` APIs.                                                                          |
| PDF engine stays shared, uncoupled from UI state.                                                       | Same synthetic PDF fixture renders in both runtimes; UI/framework import scan in `src/pdf/` fails.                                 |
| Site and app have separate entrypoints and outputs.                                                     | Build test: site artifacts require no wizard chunk; app artifacts mutate no site pages.                                            |
| Types in `src/types/`, comparable strings in `src/constants/`.                                          | Existing conventions scan extended to `.tsx` and build files without weakening current checks.                                     |
| No new `globalThis` registrations as coupling in the new wizard.                                        | Source scan for `globalThis.cv*` in `src/ui-preact/`; legacy explicitly excluded until replaced.                                   |

Phase-2 preparation implements the first static part of these rules:
`tests/boundary-scan_test.ts` transitively scans `src/application/` for UI,
DOM/framework and filesystem/platform imports (allowlist: none) and scans
`src/pdf.ts` plus `src/pdf/` for UI, DOM and framework imports.
`tests/seam-photo-reference_test.ts` proves that the `src/resume.ts` dependency
closure no longer contains `src/paths.ts`, `src/platform.ts` or `src/env.ts`.
`tests/scan-tsx_test.ts` proves the `.tsx` convention rules with fixtures. The
wider domain scan over every future root, the offline browser proof and all UI
contract checks remain open.

## 6. Runtime composition

### 6.1 Browser/PWA

Same controller and wizard components as desktop, plus:

- local validation, mapping and PDF calculation; preview via blob URL;
- PDF export as a **save dialog defaulting to the OS Downloads folder**:
  `showSaveFilePicker` with `startIn: "downloads"` as progressive enhancement in
  Chromium only (Chrome/Edge desktop 86+, Android Chrome 132+). ⚠️ Safari and
  Firefox oppose the API; there a normal blob download is the baseline and the
  browser's own settings govern the folder. The app never claims a file path in
  the browser.
- IndexedDB only per the consent rules in
  [docs/privacy-and-storage.md](privacy-and-storage.md). ✅ One ACTIVE concept
  per origin (single-writer); multiple stored drafts may exist and are
  resumable. Photo bytes live in a separate IndexedDB record per draft.
- lifecycle cleanup for timers, listeners, object URLs and pending actions.

🔒 The service worker caches only version-bound application files — never user
documents, PDFs, blob URLs, photos or IndexedDB drafts. Update technique and
cache allowlist: [docs/distribution.md](distribution.md) and
[docs/pwa-verification.md](pwa-verification.md).

### 6.2 Desktop

Same controller and wizard, with adapters for: existing bindings towards Deno;
local file storage for consented drafts and photos; export to a real path via
the **native save dialog** through the bindings, defaulting to the OS Downloads
folder (the current hardcoded export location is a defect to fix); application
menu, quit confirmation, editor navigation; WKWebView/WebView2 accessibility
requirements.

⚠️ `main.ts` keeps desktop and dev responsibilities. If desktop assets move to
Vite, the `--include src/ui` assumption and the routing in `main.ts` must be
deliberately replaced by a tested asset path — a migration step, not an
accidental side effect.

### 6.3 Current browser-dev

`POST /api` remains at most an explicit legacy dev route during the transition;
removal or dev-only retention is D0-15 after the browser composition is proven.

## 7. Role of Deno, Vite, Pages, Fresh, Astro

| Technology                  | Suitable for                                                                                    | Not suitable / not proven                                                                                          |
| --------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Deno                        | Desktop runtime, local development, verification, test orchestration, build tasks invoking Vite | Server component of the public release; required runtime in the browser bundle; excuse to avoid proven TSX tooling |
| Vite                        | Static build of the shared Preact/TSX UI, separate browser/desktop environments ✅              | Server runtime; reason for redesign; automatic privacy or accessibility guarantee                                  |
| GitHub Pages                | Static hosting of HTML/JS/CSS/icons/manifest/service worker over HTTPS                          | Dynamic endpoints, rewrites, arbitrary headers, backend storage, storage isolation between same-origin projects    |
| Fresh                       | Possible later server/portal choice once real requirements exist                                | Not for the wizard, not for the Pages release ✅                                                                   |
| Astro or simple static HTML | Candidate for the separate public site                                                          | ❓ Choice open (D0-41), see [docs/public-site.md](public-site.md)                                                  |

⚠️ Vite requires a Node build runtime. The probe confirms Node is build tooling,
not a server requirement: system Node `v24.11.1` and npm `11.21.2`; Preact
`10.29.8` and Vite `8.4.0` are exact pins, both more than seven days old when
probed. `web-probe/package-lock.json` owns the Node tree; `deno.lock` owns Deno
resolution and only records Preact for TSX typechecking. Evidence:
[preact-probe.md](preact-probe.md).

## 8. PDF preservation invariants 🧩

`src/pdf.ts` plus `src/pdf/` (one file per drawing part) is independent of the
webview and stays the only renderer for preview and export:

1. `renderPdf` remains the only entry point.
2. Preview and export share one render route; no simplified preview engine.
3. `src/pdf/data.ts` owns embedded draft JSON and photo attachments;
   compatibility changes get their own regression test, never ride in a UI
   batch.
4. The PDF carries more than the visible page: draft data and possibly the
   original photo travel as attachments — rules in
   [docs/privacy-and-storage.md](privacy-and-storage.md).
5. Generation works locally from bytes in both runtimes: no fictitious file path
   in the browser; desktop may return a real export path.
6. `src/exporter.ts` and `src/cv-import.ts` mix pure logic with runtime I/O; the
   I/O moves behind runtime ports, the pure decode/render logic stays shared.
7. Browser exports have no guaranteed final path, so contracts may not claim one
   as `SessionResult` in `src/types/session.ts` does. ✅
   `InitialRuntimeState`/`ExportResult` from
   [docs/pwa-contracts.md](pwa-contracts.md) take over that role (form
   confirmation: D0-17).

## 9. Static distribution and origin limits 📦

- base path, `start_url`, `scope`, icon links and worker registration tested for
  project-subpath **and** root/custom-domain builds;
- direct links and reloads may not require server rewrites; navigation stays
  internal or uses a deliberate hash strategy;
- cache names and worker scope may not take over other projects;
- ⚠️ namespaces do not isolate browser storage: same-origin projects share
  potential script and storage access. ✅ A dedicated custom domain is the
  decided target origin before stable public storage. Owner, repository and
  deployment details are arranged later by the project owner — deferred, not
  open design questions.

⚠️ Signing and notarisation are deferred to the final release phase — open until
then, not a design blocker (D0-37).

## 10. Top risks and countermeasures

| Risk                                           | Countermeasure                                                                                    |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Migration becomes too large                    | Characterise behaviour and extract boundaries first, then one vertical slice, then batches.       |
| Two session truths emerge                      | Controller is source of truth; hooks only subscribe and invoke actions.                           |
| Desktop breaks because of a web build          | Desktop composition, asset inclusion, native lifecycle and packaging tested from the first slice. |
| Browser release gains hidden server dependency | Offline fixture and network allowlist; no `/api` in production build.                             |
| PDF compatibility degrades                     | Renderer and attachments preserved; synthetic roundtrips in both runtimes mandatory.              |
| Shared origin undermines storage assumptions   | Dedicated origin before stable public storage; limitation documented honestly.                    |
| Service worker touches personal data           | Only version-bound app assets in an allowlist; no document or response caching.                   |
| Public site suggests too much certainty        | Claims tied to public evidence; no certification or compliance claim without proof.               |
| Portal requirements grow into release 1        | Portal stays a separate surface without framework or backend dependency.                          |

## 11. Open D0 decision points ❓

The register in [docs/pwa-execution.md](pwa-execution.md) is the central status
list; this document owns the substance of the points listed here.

| Item  | Substance                                                                                                                                     |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| D0-14 | Final folder names and dist separation.                                                                                                       |
| D0-15 | Remove `POST /api` after the browser composition, or keep dev-only with sharp scan rules.                                                     |
| D0-16 | Build runtime for Vite: Deno-only where demonstrably working, or pinned Node toolchain. Criteria fixed; versions pinned in the phase-3 trial. |
| D0-17 | Confirmation that `InitialRuntimeState`/`ExportResult` take over from `LoadedState`/`SessionResult`.                                          |
| D0-29 | ✅ Dedicated custom domain decided as target origin; deployment details deferred to the project owner.                                        |
| D0-30 | Site and app on one origin in subfolders, or separate origins — shared origin means shared storage scope.                                     |
| D0-37 | Signing/notarisation deferred to the final release phase; not a design blocker.                                                               |

## 12. D0 demonstrability 🧪

D0 is complete only when the review states per architecture rule which scan,
fixture, typecheck or manual trial guards it. A rule without a test is a wish,
not an architecture rule. The review must also confirm that nothing in this
document appears as built functionality in the README, as-built documentation or
public claims.
