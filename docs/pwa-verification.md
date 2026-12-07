# PWA verification — test strategy and evidence

_**Status: local implementation checkpoint.** The Preact wizard, browser storage
coordinator, static PWA artifact, public-site artifact and desktop packaging
path exist and are covered by `deno task verify`. A unified Playwright-like
browser harness still does not exist; browser evidence is a mix of Deno DOM
integration tests, static-artifact scans and manually recorded
Chromium/WKWebView checks. Rows that require real deployment, real browser
matrices, native dialog UX, Windows hardware, signing or reviewer approval
remain open. Execution programme: `docs/pwa-execution.md`._

**Legend:** 🎯 goal · ✅ decided · ❓ open decision · ⚠️ caveat/honest limit ·
🚧 not built yet · 🔒 privacy · 📦 distribution · 🧪 verification · 🧩
architecture

_The privacy claims tested here live in `docs/privacy-and-storage.md`: that
document is the source of truth for the claims, this document for their
evidence._

**Table shorthand used throughout:** _harness_ = browser-level evidence, either
the manually controlled Chromium/WKWebView checks already recorded or the future
automated harness · _unit_ = framework-independent controller test ·
_log/report/dump/scan_ = the recorded evidence artifact of that kind.

## Local implementation checkpoint — 7 December 2026

Repository-scope evidence is green: `deno task verify` (554 tests),
`deno task pwa:check` (8-file static artifact at root and `/simplecv/`),
`deno task pages:check` (23-file combined artifact, exact files, links and
checksums at root and `/simplecv/`) and `deno task build` (macOS compile, bundle
and ad-hoc codesign), local macOS zip/dmg packaging and release-assembly fixture
validation. Rows depending on real deployment, installed-PWA behaviour,
Windows/WebView2 hardware, native dialog UX, signing, reviewer approval or
public release infrastructure remain open and must not be upgraded by this local
evidence.

---

## 1. Principles 🎯

1. **Every claim has an implementation rule, a test and evidence.** A claim
   without a test does not go on the public site or in the UI.
2. **Synthetic fixtures always** — fictitious data only (e.g. "Ada Voorbeeld",
   `test@example.invalid`, stock-free test imagery allowed in the repo). Never
   real CVs in fixtures, issues, logs or screenshots. 🔒
3. **No bit-identical PDF assertions** (timestamps in output); PDF tests are
   semantic: text, attachments, page count, photo bytes.
4. **Automation is not proof of everything** — what cannot be automated is
   accepted manually with date, version and result (§8). ⚠️
5. **Browser behaviour is a moving target** — MDN is the interpretation source
   (§10), checked by own controlled experiments on real browsers.
6. Unexecuted tests stay visibly open in the status column; a release claim may
   never be stronger than the evidence.

---

## 2. Phase 1: characterisation before the Preact migration

🎯 Goal: pin existing behaviour so the migration exposes behavioural changes.
Runs against the **current** legacy UI. Environment for all rows except the two
marked otherwise: Deno webview harness (`tests/webview-setup.ts`, existing) +
new browser harness 🚧; evidence: fixture file + test-run log.

| Claim / invariant                                                    | Test                                                                                     | Status                                    |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------- |
| All field kinds render, yield answers per qid                        | Fixture: all 11 question types incl. repeatable groups; fill via DOM, read answers model | Unit/integration passed                   |
| Dates, year masks, period-"present" validate as now                  | Boundary matrix (year min/max, invalid date, `tot: "heden"`)                             | Unit passed                               |
| Wizard navigation, `ui.lastStepId` restore                           | Walk steps, restart, verify restored step                                                | Unit/integration passed                   |
| Autosave order: 400 ms debounce, save on step change, `beforeunload` | Assert spied binding calls in order                                                      | Unit/integration passed                   |
| Focus/dialogue behaviour (`confirmDialog`, `focusTitle`)             | Structural DOM + tabindex/focus tests                                                    | Structural passed; real keyboard open     |
| Desktop editor return preserves session                              | Open/close editor mid-session, draft intact — macOS, partly manual                       | Open                                      |
| PDF preview/export/import roundtrip                                  | See §3 — Deno + browser                                                                  | Partly existing (`tests/cv-data_test.ts`) |

**D1 gate:** this baseline is reproducibly green before any refactor.

---

## 3. PDF compatibility (continuous, both directions)

The PDF is the bridge between desktop and browser and the only reliable backup.
Evidence everywhere: test-run log.

| Claim                                              | Implementation rule                                | Test                                                                                                                              | Environment                   | Status                      |
| -------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | --------------------------- |
| Export PDF embeds draft envelope **and** photo     | `embedCvData` (`src/pdf/data.ts`, existing)        | Render synthetic draft ±photo; read attachments back; compare bytes+mime                                                          | Deno (`cv-data_test` pattern) | Existing, extend            |
| Reopen accepts only own envelope                   | `parseEnvelope`/`isCvExport`                       | Wrong PDF, no attachment, corrupt JSON, deviating `schemaVersion` → Dutch errors, no crash                                        | Deno + browser bundle         | Existing, extend to browser |
| No silent data loss on import                      | Disappeared qids stay in draft (Datamodel §7.2)    | Fixture with old qids; import; compare `answers`                                                                                  | Deno + browser                | Open                        |
| Unknown question-set id → explicit conflict choice | `IMPORT_CONFLICT` implemented                      | Fixture unknown `questions.id`; assert no auto-import, choice required, abort discards all                                        | Browser                       | Unit/integration passed     |
| Same set, different version → no conflict          | `sameSetDifferentVersion` (contracts §6)           | Fixture known `id`, deviating `version`; assert proceed with current set, visible notice, qid answers kept incl. disappeared qids | Deno + browser                | Unit/integration passed     |
| Import size bounded                                | `MAX_PDF_BYTES` (`src/constants/pdf.ts`, existing) | Oversized fixture → error, no memory explosion; decompression limits where pdf-lib offers them                                    | Deno + browser                | Existing                    |
| Untrusted PDF data never rendered as HTML          | Text nodes/sanitisation only                       | Envelope with markup-like strings; inspect DOM for injection                                                                      | Browser                       | Open                        |
| `pdf-lib` works offline in browser bundle          | Domain imports no Deno filesystem                  | Decode roundtrip dummy draft+photo in real browser, network fully off                                                             | Browser (offline)             | Open                        |

---

## 4. Network and privacy evidence in the browser 🔒

Core claim: **CV content does not leave the device.** Substantiated three ways —
none alone suffices, together no absolute guarantee (honestly stated on the
site). ⚠️

### 4.1 Canary fixtures plus network allowlist

| Claim                                 | Rule                                                                  | Test                                                                                          | Environment                                             | Evidence                            | Status                                          |
| ------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ----------------------------------- | ----------------------------------------------- |
| No requests outside own-origin assets | No backend calls in production build; `/api` absent in Pages artifact | Canary flow¹; assert allowlist-only, no canary fragment in any URL/body                       | harness vs local static server **and** real Pages trial | request log + report (CI artifacts) | Static scan passed; real Pages open             |
| No external origins in bundle         | Dependencies/fonts all bundled locally                                | Scan built bundle for external URL literals outside allowlist                                 | CI                                                      | scan                                | Static scan passed                              |
| No CV data in URL/query/history       | Wizard state internal/hash, never in `location`                       | Assert `location.href`, `document.referrer`, history entries canary-free                      | harness                                                 | log                                 | Open                                            |
| Offline full flow                     | Worker caches app files only                                          | Network off after first load: wizard → photo → preview → export download works; refresh works | harness + network emulation                             | log + short screen recording        | Chromium offline smoke passed; full matrix open |
| No analytics/telemetry                | No third-party scripts in runtime dep tree                            | Dependency review + allowlist above + manual review of runtime paths                          | review                                                  | note per release                    | Open                                            |

¹ **Canary flow detail:** fill unique synthetic strings (e.g.
`CANARY-NAAM-7f3a`, photo bytes with embedded binary marker), walk the full
flow, intercept **all** outgoing traffic — fetch, XHR, beacons, websocket,
image/script/css/ subframe/worker — on URL, headers **and** body.

### 4.2 Storage inspection

Environment all rows: harness 🚧 with isolated profile per run. Evidence:
storage dump + report.

| Claim                                                   | Rule                                                       | Test                                                                                                                                                                  | Status                                          |
| ------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Temporary writes no personal data to persistent storage | Consent gate before every store write (phase 5)            | Full temporary flow with canary; inspect IndexedDB, local/sessionStorage, cookies, Cache Storage: zero canary fragments; repeat after hard reload and browser restart | Unit passed; browser restart matrix open        |
| Remembered writes only after explicit opt-in            | as above                                                   | Inspect just before opt-in: nothing; after opt-in: draft record present                                                                                               | Unit/Chromium passed                            |
| Clearing cleans up                                      | Central clear action (design §4)                           | After clear: IndexedDB gone, no remnants anywhere; blob URLs revoked (`revokeObjectURL` demonstrable via reuse error)                                                 | Unit passed; browser inspection open            |
| Service-worker cache holds no user data                 | Worker caches allowlist assets only                        | Cache dump after full flow incl. export: app files only, no PDF/photo bytes, no blob URLs                                                                             | Static allowlist passed; cache-dump matrix open |
| Cache cleanup touches no foreign projects               | Namespaced worker scope/cache names                        | Foreign cache-name fixture in same origin survives worker update                                                                                                      | Implementation follows; real open               |
| PDF import never auto-remembered                        | Import always yields `TEMPORARY` (privacy §4.2)            | Import canary PDF into empty-storage profile; assert no write without explicit opt-in                                                                                 | Unit/integration passed                         |
| Consent metadata minimal, vanishes on withdrawal        | `consentedAt`/`appVersion` in `StoredDraft` (contracts §5) | Record holds only agreed fields, no tracking; after withdrawal: draft+photo+consent all gone, no residual trace                                                       | Unit passed                                     |
| First write atomic                                      | One transaction draft+photo+consent (contracts §5.1)       | Fail transaction halfway (mock store); assert no consentless draft, no half photo, status stays `TEMPORARY` + error — unit + integration                              | Unit passed                                     |

### 4.3 Explanation and UI copy claims

Environment all rows: harness. Evidence: test-run log.

| Claim                                                          | Rule                                             | Test                                                                                                         | Status                  |
| -------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ----------------------- |
| PDF attachment explanation shown before export                 | Export flow shows attachment info first          | Assert explanation (embedded draft data + photo) visible before export button activates                      | Open                    |
| Shared-device warning at first storage choice and start screen | Privacy §2                                       | Assert warning at first `chooseRemembered` **and** start screen; wording mentions browser profile/OS account | Open                    |
| Start screen shows drafts conservatively                       | `StoredDraftSummary` has no name/contact details | Fixture with recognisable name; assert list shows only timestamp/progress, not the name                      | Unit passed             |
| `storage.persist()` explanation honest                         | Privacy §3.6                                     | Assert wording says request-not-guarantee and recommends PDF backup                                          | Static/unit passed      |
| Finish flow requires explicit confirmation                     | Privacy §4.3; `finishSession` gated              | Finish without confirming → no clear; confirm → clear follows                                                | Unit/integration passed |

---

## 5. State machine: races, tabs, bfcache, mobile 🧪

Every row of the state-machine table (`docs/privacy-and-storage.md` §4) gets at
least one test. Environment unit+integration unless noted; evidence: test-run
log. The key ones:

| Claim                                                   | Test                                                                                                                                             | Status                        |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- |
| Remembered marked only after successful write           | Failing mock store; assert `TEMPORARY` + error, no success message, work intact                                                                  | Unit passed                   |
| Withdrawal deletes first, switches only then            | Failing delete; assert `REMEMBERED` + error, no false safety                                                                                     | Unit passed                   |
| Late saves from abandoned tab restore nothing           | Tab A clears; stale tab B fires delayed save; assert rejected on revision/session identity — two real tabs                                       | Partly existing               |
| Second tab gets takeover choice                         | Open second tab mid-session; assert conflict choice, no double writer — two real tabs                                                            | Chromium passed               |
| bfcache restore refreshes storage status                | Navigate away/back; clear in second tab meanwhile; assert correct status at `pageshow` — Chromium; MDN lifecycle as source                       | Unit passed; real open        |
| Writes during interaction, no `beforeunload` dependence | Background/kill emulation: last debounce write already done before close — harness + manual mobile (§8)                                          | Unit passed; mobile open      |
| Quota full keeps work available                         | Mock throws `QuotaExceededError`; assert honest error, RAM work intact, no success claim                                                         | Open                          |
| Corrupt/outdated schema in IndexedDB                    | Corrupt + deviating-schemaVersion fixtures; assert honest message, no silent wipe                                                                | Open                          |
| Worker update interrupts no active session              | Update mid-entry; assert notice, no forced reload; after manual reload draft intact — simulated worker versions                                  | Unit passed; real update open |
| Private window/ephemeral storage                        | Private-profile flow: temporary mode fully works, remembered choice honest about limits — Chromium/Firefox private, manual iOS; evidence: report | Open                          |
| Restart: remembered survives, memory does not           | Opt-in save, full restart; assert start in `EMPTY`, index visible, resume loads with `REMEMBERED` — + desktop manual                             | Open                          |
| Takeover by tab B stops writes in tab A                 | B takes over; assert A read-only/warned, fires no saves, its writes rejected — two real tabs                                                     | Chromium passed               |
| Update during `SAVING`/`CLEARING` does not interrupt    | Update mid-write/delete; assert transaction completes, notice waits, no forced reload — simulated versions                                       | Unit passed; real open        |
| Reload after update notice keeps remembered drafts      | Manual reload post-notice; assert new version, IndexedDB intact                                                                                  | Open                          |
| Central clear cleans everything                         | After `finishSession`: records gone, blob URLs revoked, DOM empty, file inputs reset, saves/timers stopped; late writes restore nothing          | Partly existing               |
| `IMPORT_CONFLICT` continue keeps qid answers            | Import unknown-set fixture, continue; assert qid answers incl. out-of-set qids; status `TEMPORARY`                                               | Unit/integration passed       |
| `IMPORT_CONFLICT` abort discards everything             | Same fixture, abort; assert no answers in session, no write, previous state restored                                                             | Unit/integration passed       |
| Version difference same set is no conflict              | Known id + deviating version; assert no conflict choice, notice visible, qid answers kept                                                        | Unit/integration passed       |
| Debounce write in `REMEMBERED` on content change        | Change answer; assert write with correct identity/revision; on failure `REMEMBERED` + error, work in RAM, no success message                     | Partly existing               |

### 5.0 Local multi-tab evidence — 6 December 2026

Manual Chromium evidence on `localhost:8000` covered the rows now marked
`Chromium passed`:

- a tab already editing held `cv-maker-active-session` in Web Locks;
- opening a second tab showed **Deze cv is al geopend** immediately, before any
  editing action, with takeover and browse-only choices;
- browse-only showed only metadata and no resume/delete/edit actions, while
  retaining an explicit **Toch overnemen** escape;
- takeover made the first tab read-only/warned and preserved the latest
  remembered answer in IndexedDB before ownership moved;
- a programmatic late input in the losing tab did not alter the stored record;
- voluntary return to start released the lock and woke the conflict tab;
- closing the writer released the Web Lock, after which takeover in the
  remaining tab succeeded;
- the inspected record contained `writerSessionId` and `writerRevision` and no
  additional identity data;
- unit evidence additionally proves that a resumed draft continues the stored
  write revision upward, that a repeated flush without a new controller revision
  does not write twice, and that cancelling pending saves before a central clear
  leaves no restorable record.

This is evidence for correctness in one Chromium environment, not yet the full
release browser matrix.

---

## 5a. Export paths 🧪

The save-dialog requirement (contracts §10.1) verified on all three paths.
Evidence: test-run log unless noted.

| Claim                                                               | Test                                                                                                                                                                               | Environment                            | Status                                         |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------------- |
| Desktop: native save dialog defaulting to OS Downloads              | Trigger export; assert bindings invoke native dialog with Downloads default; outcomes `written`/`cancelled`/`write-failed` correctly reported. Regression: hardcoded location gone | macOS/Windows, partly manual; + report | Implemented locally; real dialog evidence open |
| Browser picker path: `showSaveFilePicker`, `startIn: "downloads"`   | Assert picker offered in Chromium; `written` after save, `cancelled` neutral (no error, no clearing), `write-failed` honest                                                        | harness (Chromium)                     | Unit passed; real Chromium matrix open         |
| Blob fallback where picker absent (Safari/Firefox)                  | Force picker absence; assert plain download, outcomes limited to `started`/`start-failed`, no completion claim in any UI copy                                                      | harness                                | Unit passed; real browser matrix open          |
| Capabilities `savePicker`/`downloadOutcomeKnown` honest per browser | Assert detection matches real feature presence, Chromium vs Firefox/Safari                                                                                                         | harness, matrix                        | Open                                           |
| Finish confirmation still required after `written`                  | Complete picker/native save; assert `finishSession` still needs explicit confirmation                                                                                              | harness + desktop                      | Unit/integration passed; native manual open    |

---

## 6. Desktop-native acceptance

| Claim                                               | Test                                                                                                                                                        | Environment                     | Evidence             | Status                        |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | -------------------- | ----------------------------- |
| Desktop wizard = same components as browser         | Preact slice in WKWebView **and** browser (D3 gate)                                                                                                         | macOS app + harness             | log + recording      | Passed locally                |
| Existing desktop editor stays functional            | Edit question set; wizard uses new version; session survives page switch                                                                                    | macOS, partly manual            | report               | Automated passed; manual open |
| Native focus/tab order correct                      | Structural DOM+tabindex (existing `tests/tabindex_test.ts`); real keystrokes manual only — synthetic `KeyboardEvent`s never move real focus in WKWebView ⚠️ | macOS manual + structural in CI | manual report, dated | structural partly existing¹   |
| Cleanly downloaded package works offline            | Release artifact on repo-less machine, first start offline; storage choice, export, import, editor                                                          | macOS **and** Windows manual    | acceptance report    | Open                          |
| Desktop identity correct (Cmd+Tab/Dock/bundle path) | `deno task desktop:check` + manual per `docs/roadmap.md`; process metadata ≠ visible-name proof ⚠️                                                          | macOS manual                    | as above             | existing process              |
| Windows runtime works                               | Full flow on real Windows (WebView2)                                                                                                                        | Windows manual                  | as above             | Open                          |

¹ The structural part exists today in `deno task verify`/`tests/`, runnable
locally without graphics rights. Repository workflows now exist for Pages
validation and desktop release assembly, but they have not yet run in GitHub
Actions. Until then "CI" here means the local `deno task verify` run plus
manually recorded reports.

---

## 7. Accessibility

| Claim                                                                     | Test                                                                  | Environment                | Evidence             | Status                  |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------- | -------------------- | ----------------------- |
| Every field programmatically labelled                                     | Automated DOM scan per screen with fixture                            | harness                    | log                  | Open                    |
| Keyboard operation complete (focus order, dialogues, add/remove groups)   | Structural verification + manual keyboard run                         | browser + WKWebView manual | report               | Open                    |
| 200% zoom preserves operation                                             | Manual trial per platform                                             | browser/desktop manual     | as above             | Open                    |
| Status messages announced (`role="status"`/`alert` as in preview/loading) | DOM scan for live regions on error/success paths                      | harness                    | log                  | partly existing pattern |
| Screenreader experience                                                   | VoiceOver (macOS/iOS) / NVDA (Windows): filling in, errors, finishing | manual                     | report with versions | Open                    |

---

## 8. What cannot be automated (explicit) ⚠️

Accepted **manually** per release, recorded with platform, browser/OS version,
date, tester and result in the release evidence (§9). Never in CI, never
presented as "automated":

1. **iOS Safari / Android Chrome PWA behaviour** — install, background/kill,
   restart. WebKit automation proves nothing about iOS.
2. **Real keyboard focus in WKWebView** (see AGENTS.md).
3. **Cmd+Tab/Dock/app-menu identity** on macOS.
4. **Browser download destination and completion** — the browser does not share
   this reliably; manual observation documents what the user sees. (Picker and
   native-dialog paths partly exempt themselves: the app writes the bytes itself
   and knows the outcome.)
5. **Screenreader experience** and zoom.
6. **Real browser eviction** (storage pressure over days) — not forceable; the
   honest formulation in `docs/privacy-and-storage.md` §1 is part of the claim
   itself.
7. **Shared-device scenarios with real multiple OS users.**

---

## 9. GitHub Pages trial and release evidence 📦

### 9.1 Pages trial (phase 6) — environment everywhere: real GitHub Pages, no emulator

| Claim                                                    | Test                                                                                                                            | Evidence                        | Status                            |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | --------------------------------- |
| Static artifact works under project subpath **and** root | Deploy trial repo/branch; assert assets, manifest `id`/`start_url`/`scope`, icons, worker registration under both basepaths     | deploy log + smoke run          | Local artifact passed; Pages open |
| `/api` absent in production                              | `/api` request → 404; harness detects no api-fallback usage                                                                     | log                             | Bundle scan passed; Pages open    |
| Actual headers documented                                | Curl/devtools on real responses; only genuinely present headers named in distribution docs (`frame-ancestors` etc. not claimed) | header dump in distribution doc | Open                              |
| HTTPS enforced                                           | Pages setting checked and recorded — repo settings                                                                              | screenshot/audit note           | Open                              |
| Update/rollback genuinely tested                         | Two deploys, differing worker versions; old tab works, new load gets notice; rollback restores                                  | report                          | Open                              |
| No rewrite dependency                                    | Deep links/reloads exist as real files or are deliberately impossible                                                           | log                             | Open                              |

Local artifact evidence — `deno task pwa:check`: the production build was served
locally from both `/` and `/simplecv/`; the HTML, runtime assets, manifest,
icons and service worker all returned HTTP 200 under both basepaths, all
references were relative, and the built JavaScript contained no `/api`
reference. This validates the artifact shape only; real GitHub Pages headers,
HTTPS, deployment and rollback evidence remain open.

### 9.2 Release evidence (D8)

One evidence bundle per release, in repo or release notes:

- Version, source commit, checksums of all artifacts (Pages build, macOS/Windows
  packages).
- CI references for: core/TSX/convention tests, privacy contract tests both
  runtimes, storage inspections, canary/network reports, PDF matrix.
- Manual acceptance reports (§8) with dates/versions of real browsers and
  platforms (then-current Chrome, Edge, Firefox, Safari, Android Chrome, iOS
  Safari).
- Dependency/licence notices; signing choices (signing/notarisation deferred to
  final release phase ✅) and honest platform warnings.
- Outstanding unexecuted tests, explicitly named — the release claim is never
  stronger than this overview. ⚠️

### 9.3 Overall status overview (updated per phase)

| Claim cluster                           | Automatable part                                 | Manual part                                             | Status          |
| --------------------------------------- | ------------------------------------------------ | ------------------------------------------------------- | --------------- |
| No CV content over network              | canary + allowlist + bundle scan                 | review runtime paths                                    | Open            |
| Temporary writes nothing                | source privacy scan + browser storage inspection | OS traces honestly excluded in copy                     | Partly existing |
| Remember/withdraw/clear race-proof      | contract/serialisation tests + browser smoke     | Chromium two-tab proof exists; broader matrix continues | Partly existing |
| PDF is bridge/backup                    | roundtrip matrix                                 | import on real devices                                  | partly existing |
| PWA installable/offline                 | Chromium harness                                 | iOS/Android                                             | Open            |
| Export save dialog correct on all paths | picker + fallback tests                          | native dialog macOS/Windows; real download observation  | Open            |
| Desktop native parity                   | structural tests                                 | WKWebView/Windows acceptance                            | partly existing |

---

## 10. Sources

- MDN — Storage quotas and eviction criteria (storage-guarantee formulations,
  quota/eviction tests):
  `https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria`
- MDN — `pagehide`/lifecycle and bfcache (write-during-interaction rule, bfcache
  tests):
  `https://developer.mozilla.org/en-US/docs/Web/API/Window/pagehide_event`
- MDN — Web Locks API and Broadcast Channel API (multi-tab ownership evidence):
  `https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API`
  `https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API`
- `showSaveFilePicker` / File System Access API availability (Chromium-only —
  Chrome/Edge desktop, Android Chrome 132+; Safari/Firefox opposed): verify the
  support matrix at implementation time.

Sources inform test design only; their content is not copied and trials on real
browser versions remain leading — implementations differ and change.

---

## 11. Open decisions (D0) ❓

Register in `docs/pwa-execution.md` is the central status list; this document
owns the substance below.

| #        | Decision point                                                                                      | Proposal                                                                                        |
| -------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| ❓ D0-V1 | Which browser automation harness, how isolating profiles/servers without extra rights for `verify`? | Small trial phase 1; separate `test:browser`/`test:pwa` 🚧, never in `deno task verify`         |
| ❓ D0-V2 | Canary-marker convention; full request-body coverage (incl. wasm/worker channels)?                  | Binary+textual markers in photo **and** answers; network-layer interception, not fetch level    |
| ❓ D0-V3 | Testable tab-conflict detection despite heartbeat clock dependence?                                 | Injectable clock in controller; real-timing test only as smoke test                             |
| ❓ D0-V4 | Which PDF semantics asserted without bit-identical comparison?                                      | Text per page, attachment bytes, page count, photo dimensions; no pixel comparison in release 1 |
| ❓ D0-V5 | Minimal screen-recording artifact form without privacy risk?                                        | Synthetic fixtures only; artifacts in CI, not in public repo                                    |
| ❓ D0-V6 | Which concrete browser versions form the release acceptance matrix?                                 | Fix at D8 on then-current versions; deliberately no fixed list here                             |
