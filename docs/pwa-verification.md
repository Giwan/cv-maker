# PWA verification

This document owns verification evidence and outstanding release checks.
Contracts belong in [pwa-contracts.md](pwa-contracts.md); privacy promises
belong in [privacy-and-storage.md](privacy-and-storage.md). A passing local
suite does not close a row requiring real hosting, devices or owner approval.

## Evidence rules

- Tie public claims to an implementation rule, a test and recorded evidence.
  Unexecuted checks stay open.
- Use synthetic CVs, photos and canary values only, including in logs and
  screenshots. Never publish personal data as evidence.
- Test PDF semantics such as text, attachments and page counts rather than
  bit-identical files; timestamps and producer metadata may differ.
- Manual evidence records date, version/commit, OS/browser/device, fixture and
  result. Consult current platform documentation when planning tests, then
  record results from the actual target versions.

## Local implementation checkpoint - 7 December 2026

The following is a historical checkpoint. Its counts describe that run, not the
current suite or artefact size; retain them as recorded evidence.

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

## Automated and local coverage

The repository has no unified real-browser harness. Evidence combines Deno DOM
integration tests, pure/unit tests, static-artefact scans and limited manually
recorded Chromium/WKWebView checks. Use the tables below as a coverage map;
record an actual run before claiming a particular release is verified.

| Claim                             | Repository evidence                                                                                                        | Remaining limit                                                            |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Domain and session behaviour      | Draft, validation, `qid`, import, resume and save-order tests                                                              | No real layout, caret or focus proof                                       |
| Temporary and remembered storage  | Consent, failure, withdrawal, summary, atomic draft/photo and clear-order tests                                            | Real restart, eviction, private-mode and storage-pressure inspection       |
| Tab ownership                     | Lock conflict, takeover, release, stale-message and unsupported-capability tests                                           | Full two-tab/browser matrix                                                |
| Storage API ownership             | Source scan pins the owners defined by the [browser persistence policy](privacy-and-storage.md#browser-persistence-policy) | Does not inspect OS-level traces                                           |
| No production backend dependency  | Build/source scans and `pwa:check` check absence of `/api`; core use cases run locally                                     | Real network observations across target browsers                           |
| Bundled assets without telemetry  | Local dependencies/fonts/assets and static request checks; scriptless public site                                          | Per-release dependency and network review                                  |
| PDF import does not auto-remember | Import and storage-coordinator tests                                                                                       | Real-device import smoke                                                   |
| Worker caches exclude user data   | Allowlist, cache scope and cleanup tests; namespaced foreign-cache protection                                              | Real installed-PWA cache dumps and update cycles                           |
| Export-aware updates              | Dismissal, explicit loss confirmation, save-first refresh and blob-download fallback tests                                 | Real update timing and screen-reader announcements                         |
| Public information site           | `pages:check` checks files, links, checksums, locale alternates and subpath serving                                        | Pages headers, DNS and TLS                                                 |
| Desktop packaged bundle           | `wizard:packaged` checks embedded assets and WKWebView input/autosave                                                      | Windows and native UX; see [desktop verification](desktop-verification.md) |
| Release assembly                  | Packaging and release-assembly fixtures check metadata and checksums                                                       | Real runners, publication and signing                                      |

A full canary/network-interception harness is not part of `deno task verify`.
Any future harness must intercept all relevant network layers rather than only
`fetch`, use synthetic values and keep its artefacts out of the public
repository.

## PDF and export evidence

| Claim                                            | Repository evidence                                  | Remaining limit                                                              |
| ------------------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------------------------- |
| Embedded draft/photo roundtrip                   | Semantic and attachment-byte tests                   | Real-device PDF import matrix                                                |
| Hidden photo excludes image and attachment       | Visibility and hidden-import reconciliation tests    | Real-device PDF import matrix                                                |
| Unknown question-set id requires explicit choice | Conflict and cancel tests                            | Real-browser UX observation                                                  |
| Same set, different version gives a notice       | Compatibility and UI tests                           | Real-browser UX observation                                                  |
| Invalid/oversized PDFs reject                    | Size, schema and coded-error tests                   | Hostile-file matrix; tests alone do not prove bounded memory for every input |
| Untrusted PDF text stays text                    | Structural rendering tests and escaped interpolation | Dedicated real-browser markup-injection fixture                              |
| Preview/export share the renderer                | Shared render-port and export tests                  | Visual print/browser comparison                                              |
| Native save destination                          | macOS binding and adapter tests                      | macOS dialog UX and Windows hardware                                         |
| Browser picker results                           | Export adapter write/cancel/failure tests            | Real picker UX on supported browsers                                         |
| Blob-download fallback                           | Tests for honest started/start-failed behaviour      | Firefox/Safari observation; no completion proof                              |
| Export does not clear; finish is confirmed       | Export-freshness and finish UI tests                 | End-user comprehension and acceptance                                        |

## Accessibility evidence

Structural tests and `axe-core` checks run against rendered wizard, editor,
dialog, start, done and template screens. They cover accessible names, label
association, heading/document structure, invalid states and nested interactive
elements. Rules requiring real layout or computed styles are disabled in this
harness. It cannot move native focus or model the caret.

Theme tests compute token contrast; rendered contrast, target sizes and actual
keyboard behaviour still need manual inspection. Follow
[design accessibility requirements](design.md#6-accessibility-) and
[native testing precautions](desktop-verification.md#native-testing-precautions).
Manual browser coverage includes Chrome/Edge/Firefox/Safari keyboard order,
screen-reader storage/error/update announcements, 200% text scaling, touch
layout and reduced motion.

## External release evidence matrix - open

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

Repository tests cannot establish OS crash/power-loss behaviour, browser storage
eviction, native file-dialog UX, download completion or independent-user
comprehension. A release claim may be published only when its required evidence
is recorded. Local success never implies external approval.

## References

- [Desktop verification](desktop-verification.md) for native procedures and
  remaining manual acceptance.
- [Distribution](distribution.md) for publication and platform acceptance rules.
- MDN - Storage quotas and eviction:
  `https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria`
- MDN - `pagehide` lifecycle and bfcache:
  `https://developer.mozilla.org/en-US/docs/Web/API/Window/pagehide_event`
- MDN - Web Locks and Broadcast Channel APIs:
  `https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API` ·
  `https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API`
- MDN - File System Access API / `showSaveFilePicker` support matrix: verify the
  then-current matrix before each release.
