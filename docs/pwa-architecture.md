# PWA architecture

> ✅ Implemented in repository scope. `src/ui-preact/` is the production wizard
> plus the desktop question editor. Browser storage adapters, tab coordination,
> local PDF rendering/import/export, service worker, manifest, static Pages
> assembly and desktop packaging exist and are locally verified. Remaining
> uncertainty is external evidence: real hosting, real devices, Windows
> hardware, signing/notarisation and publication. The broader as-built
> desktop/browser description is in [architecture.md](architecture.md).

Legend: 🎯 goal · ✅ implemented/decided · ⚠️ caveat/honest limit · 🔒 privacy ·
📦 distribution · 🧪 verification · 🧩 architecture

Privacy promises, the storage state machine, DTOs, actions and error semantics
are specified in [privacy-and-storage.md](privacy-and-storage.md) and
[pwa-contracts.md](pwa-contracts.md) - those are the source of truth; this
document only places and enforces them architecturally.

## 1. Goal and scope 🎯

One shared CV application in two runtimes: a static browser/PWA release on a
dedicated custom domain, and the existing desktop app on macOS and Windows. The
PDF remains the portable bridge. No session synchronisation, no account, no
backend processing CV answers, photos or PDF content.

Out of scope: organisation portal, DOCX export, extra templates, cloud storage,
telemetry, PDF-renderer replacement, wizard redesign.

## 2. Three surfaces 🧩

```mermaid
flowchart TD
    site["Public information site<br/>static, no session requirements"]
    portal["Future organisation portal<br/>requirements later - deferred"]
    app["Shared CV app - browser/PWA + desktop"]
    browser["Browser composition:<br/>local modules, download, browser storage"]
    desktop["Desktop composition:<br/>bindings, local files, native lifecycle"]
    site -->|links to the app only| app
    portal -.->|no release dependency| app
    app --> browser
    app --> desktop
```

| Surface                    | Responsibility                                                                                                                                                                      | Boundary                                                                                                                                                         |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shared CV app              | Wizard, preview, PDF generation and import, deliberate choice of temporary or remembered draft storage. Same wizard components and controller in browser and in WKWebView/WebView2. | No separate browser/desktop wizards. Production browser uses local functions and bytes; no `/api` transport exists.                                              |
| Public information site    | Explains the tool, privacy boundaries, download verification, enterprise status. Static, own build boundary and output.                                                             | May share small metadata and visual tokens; never session state, photo storage or wizard bundle. Linking shares no data: no shared login, no CV content in URLs. |
| Future organisation portal | Requirements and boundaries only; deferred.                                                                                                                                         | App and site must not depend on it; release 1 must not block on it.                                                                                              |

## 3. Implemented composition 🧩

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

`src/application/` and `src/ui-preact/` are shared by both runtimes;
`src/runtime/browser/` and `src/runtime/desktop/` own runtime-specific adapters.
The wizard and question editor both live in `src/ui-preact/` - no second wizard.
The editor UI is shared source but its file port is desktop-only; without
desktop bindings it renders an honest unavailable state rather than a browser
storage fallback.

`wizard-main.tsx` detects the runtime once through
`src/runtime/detect-runtime.ts`. Missing or empty bindings select the browser;
non-empty bindings select desktop and must include `saveConcept`, `loadState`,
`clearConcept`, `closeApp` and `setUiLocale`. `app-session.ts` and
`wizard-services.ts` then compose the ports explicitly. Optional desktop render,
export and photo ports remain nullable and never fall back to browser adapters.

## 4. Folder responsibilities 🗂️

| Implemented path                           | Responsibility                                                                                                 | Explicit boundary                                                    |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `src/application/`                         | Framework-independent session controller, snapshots, actions, draft creation, validation and save coordination | No DOM, Preact, `Deno`, filesystem or browser-storage implementation |
| `src/ui-preact/`                           | Preact shell, screens, components, thin hooks                                                                  | No direct file or IndexedDB details; limited props and actions       |
| `src/runtime/browser/`                     | Browser composition, storage adapter, downloads, lifecycle                                                     | No desktop bindings, no `/api` production path                       |
| `src/runtime/desktop/`                     | Desktop composition, binding/file adapters, native lifecycle                                                   | No browser-download or service-worker logic                          |
| `src/pdf/`, `src/pdf.ts`                   | Existing PDF engine and layout                                                                                 | No framework or UI import; renderer preserved                        |
| `src/types/` / `src/constants/`            | All loose types; comparable values                                                                             | No implementation code; no per-runtime copies                        |
| `site/`                                    | Separate public information site                                                                               | No CV session, photo storage or wizard bundle                        |
| `dist/web/` · `dist/site/` · `dist/pages/` | App output · site output · optional assembled Pages artifact                                                   | Outputs never overwrite each other; `dist/pages/` is assembly only   |

## 5. Testable dependency rules 🧪

Every rule is checkable by import scan, typecheck, fixture test or scripted
build. Rows whose test depends on real browsers/devices remain external
evidence, not implementation gaps.

| Rule                                                                                                   | Test                                                                                                                           |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Domain, PDF, mapping and validation code imports no DOM, Preact, `Deno` filesystem or network storage. | Transitive import scan over `src/pdf/`, `src/resume.ts`, `src/validate.ts` and application modules fails on a platform import. |
| `src/application/` has no components, DOM references, blob URLs or framework hooks.                    | Typecheck plus source scan for DOM/Preact imports.                                                                             |
| UI components receive small props and named actions; no broad everything-object like the old `ctx`.    | Contract types in `src/types/`; compile-time props, no `typeof ctx` pass-through.                                              |
| The controller is the single source of session truth; component state holds only local UI details.     | Behaviour tests for late saves, unmounts, double submits; no second persistent store.                                          |
| Production browser uses local functions, no `/api` fallback.                                           | Build scan plus offline network test: fill in, render and download a dummy draft without any POST.                             |
| Desktop bindings are a separate transport behind a runtime port.                                       | Same use cases run in browser and desktop fixtures; only the adapter differs.                                                  |
| `main.ts` is not a browser entrypoint.                                                                 | Browser build contains neither `main.ts` nor `Deno` APIs.                                                                      |
| PDF engine stays shared, uncoupled from UI state.                                                      | Same synthetic PDF fixture renders in both runtimes; UI/framework import scan in `src/pdf/` fails.                             |
| Site and app have separate entrypoints and outputs.                                                    | Build test: site artefacts require no wizard chunk; app artefacts mutate no site pages.                                        |
| Types in `src/types/`, comparable strings in `src/constants/`.                                         | Existing conventions scan extended to `.tsx` and build files without weakening current checks.                                 |
| No broad global context object as coupling in the wizard.                                              | Component props and services are explicit; the only deliberate global is the narrow `cvShutdown` native-close hook.            |

Implemented guards: `tests/boundary-scan_test.ts` (transitive application/PDF
import boundaries), `tests/seam-photo-reference_test.ts` (`src/resume.ts`
closure contains no path/platform/env modules), `tests/scan-tsx_test.ts` (`.tsx`
convention rules), PWA source/build scans and browser-storage coordinator tests.
`deno task pwa:check` proves the static app artefact at root and `/cv-maker/`
and scans it for `/api`; the real offline browser/device matrix remains external
evidence.

## 6. Runtime composition 🔀

### 6.1 Browser/PWA

Same controller and wizard components as desktop, plus:

- local validation, mapping and PDF calculation; preview via blob URL;
- PDF export through a **save picker defaulting to OS Downloads**:
  `showSaveFilePicker` with `startIn: "downloads"` as progressive enhancement in
  Chromium only (Chrome/Edge desktop 86+, Android Chrome 132+). ⚠️ Safari and
  Firefox oppose the API; there a normal blob download is the baseline and the
  browser's own settings govern the folder. The app never claims a file path in
  the browser.
- IndexedDB only per the consent rules in
  [privacy-and-storage.md](privacy-and-storage.md). ✅ One active writing
  session per origin (single-writer); multiple stored drafts may exist and are
  resumable. Photo bytes live in a separate IndexedDB record per draft.
- lifecycle cleanup for timers, listeners, object URLs and pending actions.

🔒 The service worker caches only version-bound application files - never user
documents, PDFs, blob URLs, photos or IndexedDB drafts. Update technique and
cache allowlist: [distribution.md](distribution.md) and
[pwa-verification.md](pwa-verification.md).

### 6.2 Desktop

Same controller and wizard, with adapters for: bindings towards Deno; local file
storage for drafts and photos; export to a real path via the **native save
dialog**, defaulting to OS Downloads; application menu, quit confirmation,
editor navigation; WKWebView/WebView2 accessibility. Windows verification
remains real-hardware evidence.

`main.ts` owns HTTP routing and static serving.
`src/runtime/desktop/desktop-app.ts` owns the window, menu, close confirmation,
locale and selftest, and receives the actual bound server port. The Vite output
is embedded via `--include dist/web`; there is no legacy editor route or `/api`
fallback.

### 6.3 Retired browser-dev transport

`POST /api` is removed. Browser development serves the same static Vite artefact
as production (`deno task dev:web`); the desktop shell serves the embedded copy.
This removes the risk that a production browser build silently depends on a
development endpoint.

## 7. Role of Deno, Vite, Pages, Fresh, Astro 🛠️

| Technology         | Suitable for                                                                                    | Not suitable / not proven                                                                                          |
| ------------------ | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Deno               | Desktop runtime, local development, verification, test orchestration, build tasks invoking Vite | Server component of the public release; required runtime in the browser bundle; excuse to avoid proven TSX tooling |
| Vite               | Static build of the shared Preact/TSX UI, separate browser/desktop environments ✅              | Server runtime; reason for redesign; automatic privacy or accessibility guarantee                                  |
| GitHub Pages       | Static hosting of HTML/JS/CSS/icons/manifest/service worker over HTTPS                          | Dynamic endpoints, rewrites, arbitrary headers, backend storage, storage isolation between same-origin projects    |
| Fresh              | Possible later server/portal choice once real requirements exist                                | Not for the wizard, not for the Pages release ✅                                                                   |
| Simple static HTML | Implemented choice for the separate public site (`site/`, `scripts/build-public-site.ts`)       | No framework or server-rendering dependency; see [public-site.md](public-site.md)                                  |

⚠️ Vite requires a Node build runtime; Node is build tooling, not a server
requirement. Exact pins live in `web/package.json` and `web/package-lock.json`
(Preact `10.29.8`, pdf-lib `1.17.1`, Vite `8.4.0`). `deno.lock` owns Deno
resolution and records Preact for TSX typechecking.

## 8. PDF preservation invariants 🧩

`src/pdf.ts` plus `src/pdf/` (one file per drawing part) is independent of the
webview and stays the only renderer for preview and export:

1. `renderPdf` remains the only entry point.
2. Preview and export share one render route; no simplified preview engine.
3. `src/pdf/data.ts` owns embedded draft JSON and photo attachments;
   compatibility changes get their own regression test, never ride in a UI
   batch.
4. The PDF carries more than the visible page: draft data and possibly the
   original photo travel as attachments - rules in
   [privacy-and-storage.md](privacy-and-storage.md).
5. Generation works locally from bytes in both runtimes: no fictitious file path
   in the browser; desktop may return a real export path.
6. Runtime I/O sits behind browser/desktop ports; pure decode/render logic stays
   shared.
7. Browser exports have no guaranteed final path, so `PdfExportResult.path` is
   optional. `written` says whether the runtime knows the write completed.
   Desktop native saves return a real path; browser picker writes know success
   but not a portable path, and blob downloads know neither path nor completion.
   See [pwa-contracts.md](pwa-contracts.md).

## 9. Static distribution and origin limits 📦

- base path, `start_url`, `scope`, icon links and worker registration tested for
  project-subpath **and** root/custom-domain builds;
- direct links and reloads may not require server rewrites; navigation stays
  internal or uses a deliberate hash strategy;
- cache names and worker scope may not take over other projects;
- ⚠️ namespaces do not isolate browser storage: same-origin projects share
  potential script and storage access. ✅ A dedicated custom domain is the
  decided target origin before stable public storage. Owner, repository and
  deployment details are deferred owner tasks, not open design questions.

⚠️ Signing and notarisation are release evidence for the owner; they are not
architecture blockers.

## 10. Top risks and countermeasures ⚠️

| Risk                                           | Countermeasure                                                                            |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Future changes blur runtime boundaries         | Keep import scans, runtime ports and narrow UI service props mandatory for every change.  |
| Two session truths emerge                      | Controller is source of truth; hooks only subscribe and invoke actions.                   |
| Desktop breaks because of a web build          | Keep packaged-asset, WKWebView and release-fixture checks beside browser artefact checks. |
| Browser release gains hidden server dependency | Offline fixture and network allowlist; no `/api` in production build.                     |
| PDF compatibility degrades                     | Renderer and attachments preserved; synthetic roundtrips in both runtimes mandatory.      |
| Shared origin undermines storage assumptions   | Dedicated origin before stable public storage; limitation documented honestly.            |
| Service worker touches personal data           | Only version-bound app assets in an allowlist; no document or response caching.           |
| Public site suggests too much certainty        | Claims tied to public evidence; no certification or compliance claim without proof.       |
| Portal requirements grow into release 1        | Portal stays a separate surface without framework or backend dependency.                  |

## 11. Resolved architecture decisions ✅

The former D0 questions are settled in the implementation:

| Subject                  | Decision                                                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| Folder and dist names    | `src/application/`, `src/ui-preact/`, `src/runtime/browser/`, `src/runtime/desktop/`; outputs `dist/web/`, `dist/site/`, `dist/pages/` |
| Browser-dev `/api`       | Removed; browser and desktop compose local use cases directly                                                                          |
| Build runtime            | Pinned Node/npm only for the isolated Vite toolchain in `web/`; Deno remains test/orchestration runtime                                |
| Session/result contracts | As-built contracts are in `src/types/` and [pwa-contracts.md](pwa-contracts.md)                                                        |
| Target origin            | Dedicated custom domain remains the target; owner deployment details are external release work                                         |
| Site/app placement       | One Pages artefact: information site at `/`, application at `/app/`; storage consequences documented                                   |
| Signing/notarisation     | Protected release phase and owner evidence, not an architecture blocker                                                                |
| Public-site technology   | Simple static HTML/template rendering, no framework                                                                                    |

## 12. Demonstrability 🧪

Architecture rules are guarded by the scans, fixtures, typechecks and scripted
artefact checks described above. `deno task verify` is the mandatory local
boundary; `pwa:check` and `pages:check` add static-artefact proof. Claims that
need a real browser, device, public origin, Windows installation or signing
identity stay open in [pwa-verification.md](pwa-verification.md) until the owner
records that evidence.
