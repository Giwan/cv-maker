# PWA architecture

This document owns browser-specific architectural constraints and the recorded
PWA decisions below. The shared runtime map and dependency boundaries live in
[architecture.md](architecture.md). Contracts live in
[pwa-contracts.md](pwa-contracts.md); privacy policy and consent belong in
[privacy-and-storage.md](privacy-and-storage.md).

## Browser constraints

The browser artefact runs locally without Deno, a backend API or desktop file
bindings. Deno orchestrates tests and builds; Node/npm are isolated build tools
for Vite under `web/`, not visitor runtime requirements. Exact toolchain pins
belong in `web/package.json`, `web/package-lock.json` and `deno.lock`.

Fresh is reserved as a possible future portal choice once requirements exist; it
is not part of the wizard or static release. The public site uses static
HTML/template rendering, specified in [public-site.md](public-site.md).
Institutional routing remains a proposal in
[institutional-distribution.md](institutional-distribution.md), not a runtime
dependency of the released app.

Browser capabilities are explicit adapters, never desktop-handler fallbacks.
Missing IndexedDB or coordination primitives follow the unavailable-capability
contracts rather than silently weakening persistence or single-writer safety.
See [storage and tab contracts](pwa-contracts.md).

## Compatibility and verification

PDF compatibility changes require their own regression tests rather than riding
in a UI batch. Preserve semantic roundtrips in both runtimes; render ports,
attachments and export outcomes are specified in
[pwa-contracts.md](pwa-contracts.md#6-pdf-preview-and-export-contracts-).

Static artefact checks must prove operation at both root and project subpaths,
without a production `/api` dependency. Deployment base paths, origin isolation,
cache allowlists, worker scope, updates and rollback are owned by
[distribution.md](distribution.md). Real hosting and device checks stay open in
[pwa-verification.md](pwa-verification.md) until evidence is recorded.

Boundary enforcement belongs to the
[shared architecture](architecture.md#dependency-boundaries). Use
[conventions](conventions.md#review-and-verification) for local checks. Signing
and notarisation remain owner release evidence rather than permission to change
application boundaries.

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

## References

- [Architecture](architecture.md) for runtime compositions and dependency rules.
- [PWA contracts](pwa-contracts.md) for adapter capabilities and compatibility.
- [Privacy and storage](privacy-and-storage.md) for data-handling promises.
- [Distribution](distribution.md) for hosting, workers and release boundaries.
- [PWA verification](pwa-verification.md) for evidence and unverified claims.
