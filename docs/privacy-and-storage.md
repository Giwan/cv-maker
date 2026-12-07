# Privacy and storage

_**Status: implemented in repository scope.** The browser runtime implements
temporary-by-default drafts, explicit opt-in remembering in IndexedDB,
withdrawal/clear semantics, separate photo records, atomic draft+photo writes,
write ownership across tabs and storage-aware PWA updates. The desktop runtime
remains deliberately persistent in its local app-data directory. Verification of
every claim lives in `docs/pwa-verification.md`; the contracts are in
`docs/pwa-contracts.md`. Rows that depend on real browsers, devices or public
hosting remain evidence work rather than hidden implementation work._

**Legend:** 🎯 goal · ✅ implemented/decided · ⚠️ caveat/honest limit · 🔒
privacy · 📦 distribution · 🧪 verification · 🧩 architecture

---

## 1. Trust model and honest limits 🔒

The app processes personal data (name, contact details, career history, photo)
and is meant for use on shared devices, including libraries. The core promise:
**no CV content is ever sent to a backend** — no accounts, no sync, no
analytics, no remote fonts, no external executable scripts in the CV flow.

What we do **not** promise, and why — this is the trust core and stays prominent
in all user-facing text:

| Non-promise                               | Honest formulation                                                                                                                                                                                                                                                           |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ⚠️ No zero-trace claim                    | "Temporary" means: the application does not write personal data to persistent storage. The OS may swap memory to disk, the browser may cache styling, and screenshots or print traces are outside the app. We control only what the application itself writes.               |
| ⚠️ No permanent browser-storage guarantee | Even with consent, IndexedDB is not a backup. Browsers can evict storage under quota pressure, in private windows, through user settings or browser policy (MDN, §7). Even `navigator.storage.persist()` is a request, not a guarantee. The PDF is the only reliable backup. |
| ⚠️ No provable browser-download claim     | The browser does not reliably report whether a download completed, was cancelled or where the file went. "Finish and clear" may therefore never assume a successful download; the user explicitly confirms they are done.                                                    |
| ⚠️ No encryption/vault claim              | Stored drafts in IndexedDB or the app data directory are not encrypted. Other users of the same browser profile or OS account, and browser extensions, may be able to read them.                                                                                             |
| ⚠️ No certification claim                 | Open source and local processing improve verifiability but are not GDPR certification or a security audit.                                                                                                                                                                   |

---

## 2. Data matrix

Per data kind: where it lives, for how long, whether it crosses the network and
how it is cleared. "App write activity" means what the application itself
writes; OS/browser traces are honestly excluded above.

| Data                                             | Temporary (default)                                                                                                     | Remembered (opt-in, per draft)                                                                                                             | Network                                                             | Clearing                                                                                                      |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Answers** (`answers` in the draft)             | RAM only (session controller + DOM); no app writes to IndexedDB/file.                                                   | Browser: one IndexedDB record per draft. Desktop: `.concept.json` in app data dir, atomically written.                                     | No                                                                  | Draft-clear removes record/file; on withdrawal the stored copy is deleted first, only then back to temporary. |
| **Photo**                                        | RAM only, as bytes + blob URL.                                                                                          | Browser: **separate IndexedDB record per draft** ✅, referenced from the draft record (contracts §5.1). Desktop: `foto-<timestamp>.<ext>`. | No                                                                  | Cleared with the draft; blob URLs revoked.                                                                    |
| **PDF import** (opened CV PDF)                   | Bytes in RAM during decoding; decoded answers/photo then follow the draft regime. **Never** auto-remembers.             | Only after explicit consent for this draft.                                                                                                | No                                                                  | Import bytes vanish with the session; no copy of the source PDF is written.                                   |
| **Preview bytes** (rendered PDF)                 | RAM only: `Uint8Array` + blob URL for the iframe (the current `src/ui-preact/preview-screen.tsx` already works so).     | Never stored; preview is always temporary, even in remembered mode.                                                                        | No                                                                  | Blob URL revoked on each new render and on clear.                                                             |
| **Export PDF** (download/file)                   | Written once at the user's request via a save dialog (§4.3).                                                            | Same in both modes: the export is the end product and the bridge between devices.                                                          | No                                                                  | Outside app control once saved; the app cannot delete it and says so.                                         |
| **Consent metadata**                             | n/a — nothing written without consent, so no consent record either.                                                     | Minimal record with the draft: `consentedAt`, `appVersion`. No behaviour tracking.                                                         | No                                                                  | Cleared with the draft; withdrawal leaves no trace of the earlier consent.                                    |
| **Questions** (`cv-vragen.json` / question sets) | Default set baked in; no personal data.                                                                                 | Question-set storage (editor) is configuration, **not** personal-data storage — outside the consent flow.                                  | No in release 1 (no central question sources).                      | Editor decides; not coupled to draft clearing.                                                                |
| **App cache** (service worker)                   | Version-bound allowlist of app files only¹; never answers, photos, PDFs, blob URLs or generic responses.                | Same; IndexedDB consent storage is not worker cache and the worker never touches it.                                                       | Only fetching the app files themselves, on first visit and update.  | Old caches cleaned on update, limited to own names/scope; never foreign caches.                               |
| **Hosting logs** (static hosting)                | Host logs visitor IPs for security — hosting infrastructure, not app data; no backend exists that could log CV content. | Same.                                                                                                                                      | Yes, unavoidably when fetching static files; never with CV content. | Outside app control; honestly described in `docs/public-site.md` and `docs/distribution.md`.                  |

¹ App files means HTML/JS/CSS/icons/manifest.

### PDF attachments: what the user must know

The export PDF contains more than the visible page: as an attachment it embeds
the full draft data (`cvExportEnvelope` in `src/pdf/data.ts`) **and** the
original photo bytes — possibly including answers not on the rendered page (e.g.
disappeared qids that are deliberately retained, see
[docs/data-model.md](data-model.md) §7.2). This is required to reopen the PDF.
The user is informed about this **before** export. A visible-content-only export
variant is a later product choice, out of scope now.

### Shared-device limits ⚠️

- The app shows a shared-device warning at the first storage choice and on the
  start screen: on a shared device, "remembered" is visible to everyone using
  the same browser profile/OS account.
- Stored drafts are shown conservatively on the start screen (no unnecessary
  name or contact details in the list).
- The app cannot know who is at the device; there is no authentication, and that
  is deliberate. The limit is communicated, not hidden.

---

## 3. Temporary ↔ remembered: consent per draft

1. **Temporary is the default.** Every new draft — including one imported from
   PDF — starts temporary. No global setting auto-remembers new drafts.
2. **Remembered is explicit opt-in per draft.** The user chooses "Keep this
   draft on this device". Only when the first write **succeeds** is the draft
   remembered; a failed write leaves the draft temporary, keeps the work in
   memory and shows no success message.
3. **Withdrawal** ("don't keep after all") asks confirmation, deletes the stored
   copy first and only then switches back to temporary. Failed deletion = honest
   error, no fake-temporary state.
4. **No automatic expiry.** Remembered drafts remain until the user clears them
   — with the honest caveat that the browser may evict them earlier (§1).
5. **Clearing** is a central action that cleans up: stored draft/photo,
   controller references, DOM/file inputs, preview and photo blob URLs, pending
   saves and timers. Downloads and print traces remain outside app control and
   are named as such.
6. **`navigator.storage.persist()`** may be requested after conscious
   remembering, with an explanation that app consent and browser persistence are
   two different things. Restoration is never promised as guaranteed; the PDF
   backup is recommended.
7. **Without IndexedDB there is no remembered mode.** The composition then keeps
   the wizard memory-only and omits the persistence control; it does not write a
   fallback copy elsewhere.

---

## 4. State machine (implementable proposal) 🧩

The session controller (framework-independent, see the separation in
`docs/pwa-contracts.md` §1) is the sole owner of this state. Preact components
and runtime adapters observe and send intentions; they are not a second source
of truth.

The machine separates three storage quantities — contract fields in
`docs/pwa-contracts.md` §4:

1. **storage intent**: what the user has chosen for this draft;
2. **established storage status**: what factually holds — only `REMEMBERED`
   after the first write has succeeded;
3. **last persistence outcome**: the result of the last write or clear
   operation, including in-flight and failed attempts.

An intent does not establish a status: a failed first write leaves the draft
`TEMPORARY` **with** a visible storage error, while the intent stays visible so
the user does not lose their choice.

### 4.1 Draft states

```mermaid
stateDiagram-v2
    [*] --> EMPTY
    EMPTY --> TEMPORARY : new / import
    EMPTY --> REMEMBERED : resume stored draft
    TEMPORARY --> SAVING : choose remembered (write starts)
    SAVING --> REMEMBERED : write ok
    SAVING --> TEMPORARY : write failed (storage error)
    REMEMBERED --> CLEARING : withdraw / clear (confirmed)
    CLEARING --> TEMPORARY : delete ok
    CLEARING --> REMEMBERED : delete failed (storage error)
    TEMPORARY --> EMPTY : finish/clear (confirmed)
    REMEMBERED --> EMPTY : finish/clear (confirmed)
    TEMPORARY --> IMPORT_CONFLICT : import, unknown question-set id
    EMPTY --> IMPORT_CONFLICT : import, unknown question-set id
    IMPORT_CONFLICT --> TEMPORARY : continue on qid match
    IMPORT_CONFLICT --> EMPTY : abort (entered from EMPTY)
    IMPORT_CONFLICT --> TEMPORARY : abort (entered from TEMPORARY)
```

Exact transition table:

| Current state | Event                   | Action                                                                                           | New state                         |
| ------------- | ----------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------- |
| `TEMPORARY`   | user chooses remembered | write draft (+photo) starts                                                                      | `SAVING`                          |
| `SAVING`      | write succeeded         | update consent metadata                                                                          | `REMEMBERED`                      |
| `SAVING`      | write failed            | show error, work stays in RAM                                                                    | `TEMPORARY` (with storage error)  |
| `REMEMBERED`  | content changes         | debounce write; failure → `REMEMBERED` with storage error, work stays in RAM, no success message | `REMEMBERED`                      |
| `REMEMBERED`  | user withdraws consent  | confirmation dialogue → delete write                                                             | `CLEARING`                        |
| `CLEARING`    | delete succeeded        | keep memory, only storage gone                                                                   | `TEMPORARY`                       |
| `CLEARING`    | delete failed           | show error; draft stays marked remembered, no false safety                                       | `REMEMBERED` (with storage error) |
| any state     | user chooses clear      | confirmation → delete + memory cleanup + revoke blob URLs                                        | `EMPTY`                           |
| `EMPTY`       | new/import              | new draft, always temporary                                                                      | `TEMPORARY`                       |
| `EMPTY`       | resume stored draft     | stored draft and photo load; storage state is inherited                                          | `REMEMBERED`                      |

Additional rows — import, restart, tab conflict and app update:

| Current state            | Event                                                | Action                                                                                                                                                         | New state                                         |
| ------------------------ | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `EMPTY` or `TEMPORARY`   | PDF import with unknown question-set id              | adopt nothing, no write; show explicit choice                                                                                                                  | `IMPORT_CONFLICT`                                 |
| `IMPORT_CONFLICT`        | user chooses continue with current question set      | the decoded draft is adopted with the current question-set metadata; matching answers render by qid, unknown qids stay preserved invisibly; draft is temporary | `TEMPORARY`                                       |
| `IMPORT_CONFLICT`        | user aborts                                          | discard import bytes and decoded content                                                                                                                       | previous state (`EMPTY`/`TEMPORARY`)              |
| `EMPTY` or `TEMPORARY`   | PDF import with same question set, different version | no conflict: continue with the current question set on qid match, with a visible informative notice                                                            | `TEMPORARY` (with version notice)                 |
| any state                | app restart (tab or application reopened)            | memory is gone; runtime reads only the draft index; stored drafts remain resumable                                                                             | `EMPTY`                                           |
| `TEMPORARY`/`REMEMBERED` | second tab opens the app                             | no write; second tab gets conflict choice (take over or read-only)                                                                                             | unchanged in first tab                            |
| `TEMPORARY`/`REMEMBERED` | second tab chooses take over                         | the old writer flushes, then loses write ownership; its visible memory becomes read-only                                                                       | unchanged; write ownership moves                  |
| `SAVING`/`CLEARING`      | second tab chooses take over                         | the takeover waits until the in-flight transaction completes; no interruption mid-transaction                                                                  | unchanged; write ownership moves after completion |
| any state                | late write from abandoned tab or after clear         | reject writes after ownership loss; never restore cleared data                                                                                                 | unchanged                                         |
| `TEMPORARY`/`REMEMBERED` | worker update available                              | notify only, never force reload during active session                                                                                                          | unchanged (with update notice)                    |
| `SAVING`/`CLEARING`      | worker update available                              | activation waits for a flush and the ordered storage queue; no interruption                                                                                    | unchanged; transaction completes                  |
| any state                | user deliberately reloads after update notice        | new version loads; `REMEMBERED` drafts intact (IndexedDB is outside cache versioning)                                                                          | `EMPTY`                                           |

### 4.2 Resuming

- At startup the runtime reads only the draft index (ids, updated time — no
  content needed for the list).
- ✅ **One active draft per origin** (single-writer). Multiple stored drafts can
  exist side by side and are each individually resumable and deletable via a
  stable draft id (see `docs/pwa-contracts.md`).
- Resuming loads one draft into the controller; the loaded content inherits the
  storage status of the stored record (`REMEMBERED`).
- A draft from PDF import **never** inherits a storage status: import always
  yields `TEMPORARY`, regardless of what PDF metadata might suggest.
- Unknown question-set **id** on import: `IMPORT_CONFLICT` with explicit choice
  (continue with the current question set on qid match, or abort) — never silent
  data loss.
- Same question set with a **different version** is no conflict: import proceeds
  with the current question set on qid match, with a visible informative notice.
  Answers are retained per qid, including qids no longer in the current version.

### 4.3 Download/export status and finishing

- `FINISH` is split into separate user actions:
  1. **Export/save** — the PDF is saved through a save dialog defaulting to the
     OS Downloads folder. Desktop uses the implemented native save dialog via
     bindings — outcome known. Browser uses `showSaveFilePicker`
     (`startIn: "downloads"`) where available — outcome known. The blob-download
     fallback gives no reliable completion or cancellation status: the app
     records at most "download started at time X" and claims nothing about the
     file afterwards.
  2. **Finish gate** — the finish button remains disabled until a successful
     export exists for the current draft. Editing afterwards makes that export
     stale and disables finishing again until a fresh export succeeds.
  3. **Clear confirmation** — only after the explicit **Ja, afronden**
     confirmation does the app perform the clear action. Finishing itself saves
     no PDF.
- Cancelling or unknown download status never clears anything.
- This split replaces the legacy `finishSession` flow, in which finishing and
  clearing were one binding; the migrated desktop wizard already implements the
  separation.

### 4.4 Multiple tabs

- ✅ Scope for release 1: **one active draft per origin** with single-writer.
  Multiple stored drafts may coexist and be resumable — only the number of
  simultaneously actively edited drafts is one.
- A second tab opening the app sees the existing session and gets a choice: take
  over (the other tab becomes read-only/warned) or only browse stored drafts.
- Stored writes carry the session identity and a monotonically increasing
  revision as ownership metadata. The write guard is the current tab-ownership
  state: a late write from a tab that handed over or lost ownership is rejected.
  There is no restoration of cleared information via late saves, timers or other
  tabs.
- ✅ Detection mechanism: an exclusive Web Lock marks the one active writing
  session for the origin and is released automatically when the tab crashes or
  closes. `BroadcastChannel` carries takeover and release notifications. No
  personal data or heartbeat record is written for this coordination. Web Locks
  are available in the release-target browsers (Chrome 69+, Edge 79+, Firefox
  96+, Safari 15.4+); without either primitive the app must present active
  editing as unavailable rather than silently weakening single-writer safety.
- A takeover during an in-flight `SAVING`/`CLEARING` transaction waits until
  that transaction completes; write ownership moves only afterwards, never
  mid-transaction. The takeover retry budget is 1.5 seconds (15 attempts at 100
  ms). A timeout only reports that takeover failed and never moves ownership;
  the user can retry or close the other tab.
- A central clear first cancels the pending debounce. Already-started writes
  remain ordered before the clear through the save and storage queues, so a late
  timer cannot restore a cleared record.

### 4.5 App updates (service worker)

- An available worker update is reported, never force-loaded during an active
  session; no automatic `skipWaiting` interrupting entry work.
- `REMEMBERED` drafts survive an app update because IndexedDB sits outside cache
  versioning. The storage record carries `storageSchemaVersion`; because no
  public browser release exists, migration of pre-release development records is
  out of scope. A future public schema change requires a tested migration or an
  honest "not readable" path before release — no silent corruption.
- Activating an update first flushes pending saves and waits for the ordered
  storage queue. An in-flight transaction itself is atomic (one IndexedDB
  transaction for draft+photo) and is not interrupted.

### 4.6 Lifecycle without `beforeunload` trust

- Remembered drafts are written **during interaction** (debounce + step change),
  as the desktop wizard already does (`src/application/save-coordinator.ts`).
  Mobile browsers do not guarantee `beforeunload`/ `unload` execution on
  backgrounding or kill (MDN sources, §7); the app never relies on them for
  persistence.
- bfcache restore re-establishes the visible session from the controller; on
  `pageshow` with `persisted` the app refreshes the stored-draft index. It does
  not silently mutate the active draft.

---

## 5. Implementation decisions ✅

The implementation decisions are settled and visible in the current code:

- **Tab coordination:** exclusive Web Lock for write ownership plus
  `BroadcastChannel` takeover/release messages; unsupported primitives block
  active editing honestly (`src/runtime/browser/`).
- **Import conflict:** an unknown question-set id shows a dialog with **Toch
  openen** or **Annuleren**; continuing adopts answers by `qid` and never
  silently drops them (`src/ui-preact/use-pdf-import.ts`).
- **Stored-draft summaries:** the start screen shows update time and progress
  metadata only, never names or contact details (`StoredDraftSummary`).
- **Persistence request:** after the first successful remembered write the app
  requests `navigator.storage.persist()` where available and presents it as a
  request, never a guarantee.

Deployment details of the dedicated custom domain remain owner actions (see
`docs/distribution.md`).

---

## 6. Relationship to the existing code

- Desktop: `.concept.json` and photo files are persistent local application data
  (`src/store/concept.ts`, `src/store/photos.ts`), cleared only after explicit
  finish/close choices. This is deliberate desktop behaviour, not browser
  consent bypass.
- Browser: memory is the default; IndexedDB writes happen only through
  `src/runtime/browser/browser-draft-store.ts` after explicit opt-in. The source
  scan pins that no localStorage, sessionStorage or cookies are used and that
  only that file touches IndexedDB.
- `beforeunload` flushing is best-effort only. Persistence happens during
  interaction through debounce and step-change saves
  (`src/application/save-coordinator.ts`).
- Migration of drafts from the development version is out of scope; this design
  gives no permission to delete existing user files.
- Question-set storage (editor) remains configuration and sits outside the
  consent flow, but is not conflated with personal-data storage in the UI.

---

## 7. Sources

- MDN — Storage quotas and eviction criteria:
  `https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria`
- MDN — `pagehide` event and lifecycle/bfcache:
  `https://developer.mozilla.org/en-US/docs/Web/API/Window/pagehide_event`
- MDN — Web Locks API and Broadcast Channel API (same-origin write ownership and
  tab notifications):
  `https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API`
  `https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API`
- GitHub Pages — visitor IP logging:
  `https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages`

These sources govern the formulations in §1 and §4.6; their content is not
copied but serves as a checkable reference during implementation.
