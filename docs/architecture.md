# Architecture

CV-maker composes one shared application and domain into desktop and browser/PWA
runtimes. This document owns their layer boundaries, dependency rules and
composition roots. Feature behaviour and operational procedures live in the
[owning documents](#references).

## Runtime compositions

The desktop is a Deno program with an OS webview: WKWebView on macOS and
WebView2 on Windows. The browser/PWA is a static bundle with local adapters.
Neither composition has a network application API or server-side CV processing.

```mermaid
flowchart TD
    UI[Shared Preact wizard and question editor] --> APP[Application controller and use cases]
    APP --> DOMAIN[Validation, mapping and PDF engine]
    APP --> PORTS[Typed runtime ports]
    PORTS --> BROWSER[Browser: memory, IndexedDB and downloads]
    PORTS --> BINDINGS[Desktop: typed native bindings]
    BINDINGS --> BRIDGE[Binary bridge and handler set]
    BRIDGE --> FACADE[Session façade]
    FACADE --> FILES[Local files and native save dialog]
    FACADE --> DOMAIN
```

The webview knows no filesystem paths; the Deno side knows no DOM. Desktop
bindings cross that boundary. Browser adapters call shared use cases locally,
without passing through the desktop handlers.

### Desktop composition

`main.ts` starts the server and delegates desktop lifecycle to
`src/runtime/desktop/desktop-app.ts` when `src/desktop.ts` finds a window
constructor. Without one, the entry point serves browser development assets. The
desktop composition receives the actual bound TCP port for navigation.

`desktop-app.ts` owns the window, menu, locale, close guard and selftest.
`src/bindings.ts` gathers handlers; `src/transport/bridge.ts` applies argument
and result encoding. Handlers import the narrow `src/session.ts` façade rather
than individual storage implementations.

The façade composes `src/application/`, `src/store/`, `src/exporter.ts` and
`src/questions-io.ts`. Storage adapters implement the ports in
`src/types/storage.ts`. `src/runtime/desktop/` owns native save destinations and
photo-reference resolution. Transport envelopes and compatibility bindings are
specified in [PWA contracts](pwa-contracts.md).

Development identity, close behaviour and embedded assets:
[desktop verification](desktop-verification.md). Packaging and permissions:
[distribution](distribution.md).

### Browser and UI composition

Vite builds `web/` and `src/ui-preact/` into `dist/web/`. `wizard-main.tsx`
mounts `WizardApp` on `/` or `EditorApp` on `/beheer`.
`src/runtime/detect-runtime.ts` detects the runtime once; `app-session.ts` and
`wizard-services.ts` compose explicit adapters. Incomplete desktop capabilities
produce a boot error rather than a fallback to browser ports.

The application controller owns immutable session snapshots. Components
subscribe through focused hooks and send answer or navigation intentions;
component state holds only local interaction details. The save coordinator
orders revisions through an injected `ConceptSavePort`. Browser composition adds
its draft store and storage coordinator behind that port.

The question editor uses `src/application/question-editor-controller.ts` and a
desktop-only question-file port. Without those bindings, `/beheer` renders an
unavailable state rather than substituting browser storage. Wizard and editor
navigation replaces the mounted application rather than sharing mounted session
state.

PDF import, preview and export load dynamically so `pdf-lib` stays outside the
entry chunk. Photo transcoding wraps the selected runtime photo port. Locale
providers resolve dictionaries at the UI boundary; application and PDF code
receive resolved data rather than importing Preact context.

Browser-specific decisions: [PWA architecture](pwa-architecture.md). Interaction
and visual behaviour: [design](design.md). Locale resolution and maintenance:
[localisation](localisation.md#current-maintenance).

## Dependency boundaries

| Layer                  | Responsibility                                           | Forbidden dependencies                                                    |
| ---------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------- |
| `src/application/`     | Controller, draft operations, validation and use cases   | DOM, Preact, filesystem, environment and runtime implementations          |
| Domain and PDF         | Questions, mapping, validation, render and decode        | UI, framework, filesystem and network-storage implementations             |
| `src/ui-preact/`       | Components, presentation decisions and interaction hooks | Direct filesystem or IndexedDB operations; runtime implementation details |
| `src/runtime/browser/` | Browser storage, downloads and lifecycle                 | Desktop bindings and native file handling                                 |
| `src/runtime/desktop/` | Bindings, native lifecycle and file adapters             | Browser-download and service-worker logic                                 |
| `site/`                | Public information and evidence                          | CV session state, photo storage and wizard bundle                         |

Presentation `.tsx` files import only `preact` and project modules, never
`node:`, `jsr:`, `npm:` or other framework packages. They must not import
`src/env.ts`, `src/paths.ts`, `src/platform.ts`, `src/storage.ts` or
`src/ui.ts`. DOM event adaptation belongs in `dom-events.ts`; interaction hooks
own cross-render lifecycle. Detailed composition rules:
[conventions](conventions.md#component-composition).

Boundary tests scan application/PDF dependency closures and presentation
imports. Component props remain narrow service bundles rather than a global
context object. Binary values cross runtime boundaries as bytes or managed
object URLs; portable photo references keep filesystem paths out of the domain.

### PDF composition

`src/pdf.ts` is the renderer entry point. Templates bind themes and renderers;
layout and spec modules return drawing decisions as data. `src/pdf/draw.ts` and
`src/pdf/photo.ts` own direct drawing calls; text helpers compose draw specs
through that boundary.

Preview and export use the same renderer. `src/pdf/data.ts` owns embedded draft
and photo attachments; decoding is pure and persistence is a separate use case.
Attachment structure and template identity belong in the
[data model](data-model.md); visible design belongs in [design](design.md).
Export results and resource lifetimes belong in
[PWA contracts](pwa-contracts.md#6-pdf-preview-and-export-contracts-).

### Entry points and static assets

The desktop HTTP router serves `/`, `/beheer` and immutable `/assets/` files
from the Vite output. HTML is `no-store`; absent build output returns 503. Other
routes, including `/api`, return 404. All business actions use bindings.
Embedded asset resolution is relative to `import.meta.url`, not the process
working directory; see [desktop verification](desktop-verification.md).

The public information site has its own build into `dist/site/`. Pages assembly
combines it with `dist/web/` into `dist/pages/`, with the site at `/` and the
application at `/app/`. Build outputs do not overwrite one another. Site
rendering and locale links belong in [public-site.md](public-site.md); base
paths, workers and publication belong in [distribution.md](distribution.md). A
future institutional portal remains a separate surface, without a release or
runtime dependency from the app or site.

## References

| Owner                                           | Scope                                                            |
| ----------------------------------------------- | ---------------------------------------------------------------- |
| [PWA architecture](pwa-architecture.md)         | Browser-specific constraints and recorded architecture decisions |
| [Data model](data-model.md)                     | Questions, draft schema, `qid` mapping and PDF attachments       |
| [Privacy and storage](privacy-and-storage.md)   | Privacy policy, consent and storage state machine                |
| [PWA contracts](pwa-contracts.md)               | Session, persistence, export and lifecycle contracts             |
| [Design](design.md)                             | Wizard behaviour, visual roles and PDF design                    |
| [Localisation](localisation.md)                 | Translation maintenance and accepted design history              |
| [Desktop verification](desktop-verification.md) | Native identity, lifecycle and packaged proof                    |
| [PWA verification](pwa-verification.md)         | Evidence, automation limits and external release matrix          |
| [Public site](public-site.md)                   | Site rendering, editorial design and content requirements        |
| [Distribution](distribution.md)                 | Artefacts, origins, worker policy and publication                |
| [Conventions](conventions.md)                   | Documentation-first workflow, TDD and implementation rules       |
| [README](../README.md)                          | Quick start, tasks and document index                            |
