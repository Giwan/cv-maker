# PWA verification - test strategy and evidence

> **Status: repository implementation verified locally; external release
> evidence open.** The Preact wizard/editor, browser storage coordinator, tab
> coordination, static PWA artefact, public-site artefact and desktop packaging
> path exist and are covered by local automated checks. There is no unified
> Playwright-like browser harness: browser evidence is a mix of Deno DOM
> integration tests, static-artefact scans, unit/integration tests and limited
> manually recorded Chromium/WKWebView checks. Rows that require real
> deployment, a real browser or device matrix, native dialog UX, Windows
> hardware, signing or reviewer approval remain open.

Claims tested here live in [privacy-and-storage.md](privacy-and-storage.md)
(source of truth for claims); contracts in [pwa-contracts.md](pwa-contracts.md).

## Local implementation checkpoint - 7 December 2026

Repository-scope evidence is green:

- `deno task verify` - 554 tests passing, plus format, lint and type checks;
- `deno task pwa:check` - 8-file static application artefact validated at `/`
  and `/cv-maker/`, including relative references and absence of `/api`;
- `deno task pages:check` - 23-file combined artefact validated at `/` and
  `/cv-maker/`, including exact file set, internal links and checksums;
- `deno task build` - macOS compile, bundle and ad-hoc codesign;
- local macOS zip/dmg packaging and release-assembly fixture validation.

This checkpoint does **not** upgrade rows that depend on real hosting, installed
PWA behaviour, Windows/WebView2 hardware, native dialog UX, signing, reviewer
approval or public release infrastructure.

## 1. Principles 🎯

1. **Every public claim has an implementation rule, a test and evidence.** A
   claim without evidence does not go on the public site or in the UI.
2. **Synthetic fixtures always** - fictitious data only, never real CVs in
   fixtures, issues, logs or screenshots. 🔒
3. **No bit-identical PDF assertions** - timestamps and producer metadata can
   legitimately differ. PDF tests are semantic: text, attachments, page count,
   photo bytes.
4. **Automation is not proof of everything.** What cannot be automated is
   recorded manually with date, version, platform and result.
5. **Browser behaviour is a moving target.** MDN informs test design; real
   target versions remain leading.
6. Unexecuted tests stay visibly open; a release claim may never be stronger
   than the evidence.

## 2. Automated/local evidence ✅

| Claim cluster                           | Existing evidence                                                                                                                                                             | Honest limit                                                                                                                                                         |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain and session behaviour            | Unit/integration tests cover draft creation, answers, validation, qid reuse, resume, import compatibility and save ordering                                                   | Does not measure browser rendering or real focus                                                                                                                     |
| PDF bridge                              | Roundtrip tests cover visible text, embedded `cv-data.json`, photo attachment bytes, schema-version rejection and import size limits                                          | Real-device opening of PDFs remains external                                                                                                                         |
| Browser storage state machine           | Coordinator tests cover temporary-by-default, opt-in, withdrawal, summaries, atomic draft+photo transactions, writer ownership and clear ordering                             | Browser restart/eviction inspection remains external; without IndexedDB the app intentionally has no remembered mode; no pre-release storage migration reader exists |
| Tab ownership                           | Coordinator tests cover lock conflict, takeover, release, stale messages, read-only handover and unsupported primitives                                                       | Real multi-tab/browser combinations remain external                                                                                                                  |
| No production `/api` dependency         | Static scans plus `pwa:check`; `POST /api` is removed and the built bundle is scanned for `/api` references                                                                   | Does not replace real network observation                                                                                                                            |
| Browser storage implementation boundary | Source scan permits IndexedDB only in the browser draft-store adapter and forbids cookies/localStorage/sessionStorage                                                         | Does not inspect OS-level traces outside the browser profile                                                                                                         |
| Service-worker cache scope              | Static worker tests/checks verify relative precache, cache naming, navigation fallback, activation cleanup and no user-data caching rules                                     | Real installed-PWA cache/update behaviour remains external                                                                                                           |
| PWA update data-safety flow             | UI tests cover dismissal, export-first refresh, download-before-refresh fallback, explicit loss confirmation, failed/cancelled export feedback and unload-warning suppression | Real installed-PWA update timing, picker/download completion and screen-reader announcement remain external                                                          |
| Public information site                 | `pages:check` verifies exact files, scriptless/formless information pages, links, checksums and subpath serving                                                               | Real Pages headers/DNS/TLS remain external                                                                                                                           |
| Desktop packaged bundle                 | `wizard:packaged` proves embedded production assets, content types/cache policy, retired routes, real WKWebView input and autosave                                            | Windows/WebView2 and manual native UX remain external                                                                                                                |
| Release assembly                        | Packaging scripts produce metadata and SHA-256 checksums; release assembly is fixture-tested locally                                                                          | GitHub runners/publication/signing remain external                                                                                                                   |

## 3. Network and privacy evidence 🔒

Core claim: **CV content does not leave the device.** Repository evidence is
strong but intentionally bounded:

| Claim                                            | Current evidence                                                                       | Open evidence                                                    |
| ------------------------------------------------ | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| No backend calls in the production browser build | `/api` is absent; static and build scans pass; PDF/preview/export are local code paths | Real browser network logs across target matrix                   |
| No external origins in runtime assets            | Dependencies/fonts/assets are bundled locally; static scans pass                       | Release-time dependency review per published version             |
| Temporary writes no personal data persistently   | Unit/integration tests and storage-source boundary pass                                | Browser-profile inspection after reload/restart on target matrix |
| Remembered writes only after explicit opt-in     | Coordinator and UI tests pass                                                          | Real-browser inspection matrix                                   |
| Withdrawal/clear removes stored draft and photo  | Atomic transaction and clear-order tests pass                                          | Browser storage inspection matrix                                |
| Service worker holds no user data                | Static allowlist and worker tests pass                                                 | Cache dump after real installed-PWA export/update flow           |
| Foreign same-origin caches are not deleted       | Activation cleanup is namespaced to `cv-maker-` in tests                               | Real Pages/custom-origin validation                              |
| PDF import never auto-remembers                  | Import/coordinator tests pass                                                          | Real-device import smoke                                         |
| No analytics or telemetry                        | No analytics dependency/code path; information site is scriptless                      | Per-release dependency review remains required                   |

A full canary/network-interception harness is not part of `deno task verify`. If
added later it must use synthetic canary strings and bytes, intercept all
network layers rather than only `fetch`, and keep artefacts out of the public
repository.

## 4. PDF compatibility evidence 🧩

The PDF is the bridge between desktop and browser and the portable backup.

| Claim                                                        | Current evidence                                                     | Open evidence                                                    |
| ------------------------------------------------------------ | -------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Export embeds draft JSON and a visible photo attachment      | Characterisation/roundtrip tests pass                                | Real-device import matrix                                        |
| Hidden photo omits the PDF image and attachment              | Photo-visibility render and hidden-import reconciliation tests pass  | Real-device import matrix                                        |
| Import restores answers/photo into a temporary browser draft | Unit/integration tests pass                                          | Real browser/device matrix                                       |
| Unknown question-set id requires explicit choice             | Unknown-set tests pass; cancel discards the import                   | Real browser UX observation                                      |
| Same set, different version opens with informative notice    | Compatibility and UI tests pass                                      | Real browser UX observation                                      |
| Oversized/invalid PDFs fail without unbounded memory use     | Existing size/schema/error tests pass                                | Hostile-file matrix remains open                                 |
| Untrusted PDF text is rendered as text, not HTML             | Preact escapes interpolated text by design; structural UI tests pass | Dedicated markup-injection fixture in real browsers remains open |
| Preview/export use the same bytes                            | Shared render port and export tests pass                             | Visual print/browser comparison remains manual                   |

## 5. Export path evidence 📦

| Path                              | Current evidence                                                         | Open evidence                                                   |
| --------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------- |
| Desktop native save dialog        | macOS binding/adapter tests and local implementation evidence            | Real macOS dialog UX and Windows/WebView2 hardware verification |
| Browser File System Access picker | Browser export adapter tests cover write/cancel outcomes where available | Real Chromium picker UX matrix                                  |
| Blob download fallback            | Adapter tests cover honest download-started behaviour                    | Real Firefox/Safari download observation                        |
| Export/finish separation          | UI tests prove export does not clear and finish requires confirmation    | Manual end-user acceptance                                      |

## 6. Desktop-native evidence 🖥️

Local macOS evidence exists for compile, bundle, ad-hoc signature, packaged
asset serving, real WKWebView input and autosave. Still manual or
hardware-bound:

- Cmd+Tab, Dock, application menu and Quit identity in development and
  production builds;
- native save-dialog behaviour, default Downloads location and overwrite
  confirmation;
- resume/close acceptance flow on a clean machine;
- Windows taskbar/Alt+Tab, icon, window title, text scaling, WebView2 preview,
  app-data paths, save dialog and quit behaviour;
- independent-user acceptance on macOS and Windows.

These rows are intentionally open even though the implementation is present.

## 7. Accessibility evidence ♿

Automated checks cover semantics at two levels. Structural tests assert labels,
ids, `aria-labelledby`, invalid-state attributes, dialog structure, step
navigation semantics and the shortcut key mapping. `axe-core` also runs in
`deno task verify` against the rendered wizard, editor, dialogs, start and done
screens and the template page; its semantic rules (accessible names, label
association, document structure, nested interactive elements) fail the suite on
violation. Rules that need real layout or computed styles, including colour
contrast and target size, are disabled there. The deno-dom harness does not
measure layout, move real focus or model the caret. Manual evidence is still
required for:

- keyboard order and visible focus in Chrome/Edge/Firefox/Safari;
- screen-reader announcement of the storage control, error summaries and update
  notice;
- 200% text scaling / zoom in browser and desktop;
- colour contrast of the token pairings;
- touch target size and mobile browser layout;
- reduced-motion behaviour if animation is added later.

## 8. What cannot be automated here ⚠️

Repository tests cannot honestly close:

- browser eviction of IndexedDB under real storage pressure;
- OS/browser crash timing and power loss;
- exact native file-dialog UX and download completion;
- public GitHub Pages response headers, DNS, TLS and custom-domain behaviour;
- installation prompts, home-screen behaviour and update timing on physical
  Android/iOS devices;
- Gatekeeper/SmartScreen UX and signing/notarisation acceptance;
- independent-user comprehension of privacy copy and export/finish separation.

Manual evidence must name date, version/commit, OS/browser/device, fixture and
result. Screenshots or recordings may contain synthetic fixtures only.

## 9. External release evidence matrix - open 📦

| Claim cluster                         | Required owner/external evidence                                                                  | Status                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Real GitHub Pages deployment          | DNS/custom domain, HTTPS setting, real response headers, deployment/update/rollback observations  | Open - owner                                |
| Public-site links and download claims | Published URLs, release assets, checksum verification from a clean network/machine                | Open - owner                                |
| Browser/PWA install matrix            | Chrome/Edge/Firefox/Safari, Android Chrome and iOS Safari install/offline/restart/update evidence | Open - external devices                     |
| Storage persistence matrix            | Browser restart, profile restart, private-mode differences, quota/eviction inspection             | Open - external devices                     |
| Multi-tab matrix                      | Real two-tab takeover/release/conflict evidence per target browser                                | Limited Chromium evidence only; matrix open |
| Windows desktop release               | Real Windows hardware, WebView2 runtime, save dialog, paths, scaling, identity and acceptance     | Open - hardware                             |
| macOS native UX                       | Cmd+Tab/Dock/menu/Quit, clean download/run, Gatekeeper behaviour                                  | Open - manual owner pass                    |
| Signing/notarisation                  | Certificates/identities, CI secrets, signed artefacts, Gatekeeper/SmartScreen evidence            | Open - owner/security decision              |
| GitHub Releases                       | Workflow runs, protected environment approval, published assets, checksum verification            | Open - owner                                |
| Reviewer/reporting channel            | Named content/security reviewer and working public reporting channel                              | Open - owner                                |

A release claim may be published only when its row has real evidence. Local
implementation success is necessary but not sufficient for these rows.

## References 📖

- MDN - Storage quotas and eviction:
  `https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria`
- MDN - `pagehide` lifecycle and bfcache:
  `https://developer.mozilla.org/en-US/docs/Web/API/Window/pagehide_event`
- MDN - Web Locks and Broadcast Channel APIs:
  `https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API` ·
  `https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API`
- MDN - File System Access API / `showSaveFilePicker` support matrix: verify the
  then-current matrix before each release.

Sources inform test design only; real browser versions and devices remain
leading because implementations differ and change.
