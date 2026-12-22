# Contracts for desktop and browser

> **Status: as-built in repository scope.** This document describes contracts
> that exist in the current code. Privacy rules and user-visible promises:
> [privacy-and-storage.md](privacy-and-storage.md); runtime placement:
> [pwa-architecture.md](pwa-architecture.md); evidence and remaining external
> checks: [pwa-verification.md](pwa-verification.md).

The authoritative types live in `src/types/`; comparable strings in
`src/constants/`. This document explains the contracts and points to those
files. It is not a second type definition to copy blindly.

## 1. Separation of responsibilities 🧩

```mermaid
flowchart TD
    A["Preact components<br/>read snapshots/view models<br/>call limited services"] --> B["Application controller<br/>owns active session and revision"]
    B --> C["Runtime services<br/>browser or desktop adapters"]
    C --> D["Shared domain<br/>questions, validation, JSON Resume,<br/>PDF bytes and PDF attachments"]
```

- Components keep no copy of the draft as a second source of truth.
- The application controller knows no Preact, DOM, file paths or IndexedDB.
- Runtime services know no wizard navigation or field validation.
- Domain code knows no Deno filesystem, browser storage or rendering framework.
- There is deliberately **no single broad `RuntimeCapabilities` object**.
  Capabilities are expressed by runtime composition: desktop receives native
  save/photo/storage services; browser receives browser storage, object-url,
  render and download services. Optional services are nullable in UI props
  instead of being guessed from user agents.

## 2. Session controller contract 🔗

`src/types/application.ts` defines the active-session boundary:

```ts
interface SessionSnapshot {
  revision: number;
  questions: QuestionSet;
  concept: ConceptFile | null;
  stepIndex: number;
}
```

`revision` increments monotonically; components may use it to recognise stale
asynchronous work; answers, photos and PDF bytes may not be logged. `concept` is
the active in-memory draft; `stepIndex` the active wizard step.

The controller surface is intentionally small:

- `snapshot()` returns the immutable current snapshot;
- `subscribe(listener)` returns an unsubscribe function;
- `startNewConcept()` creates a draft for the active question set;
- `adoptConcept(concept)` replaces the active draft (resume/import);
- `clearConcept()` removes only the in-memory draft;
- `setAnswer(qid, value)` and `removeAnswer(qid)` mutate the draft through
  domain draft operations;
- `goToStep(stepIndex)` changes the visible step.

The controller does not save by itself. `SaveCoordinator`
(`src/application/save-coordinator.ts`) observes changes, debounces 400 ms,
flushes on accepted step changes, orders asynchronous saves through a queue and
can be explicitly flushed with `saveNow()`. Each port write receives the concept
from the same snapshot used for the revision decision; a port never re-reads the
controller to select a different draft. A rejected write leaves the revision
unwritten so an explicit retry can attempt the same snapshot again. Save history
is scoped to the draft creation timestamp: clearing the last answer after a
persistent save persists an empty answer set, while a fresh or never-saved empty
draft remains unsaved. A port may expose `hasPersistentDraft(concept)` to
identify an already persisted draft, including direct opt-in or resume writes
outside the coordinator. Browser temporary no-ops do not mark answers
persistent; ports without this capability retain the normal persistent-write
default.

## 3. Browser storage contract 💾

`src/types/browser-storage.ts` is authoritative. Intent and mode are separate:

```ts
type StorageIntent = "temporary" | "remembered";
type StorageMode = "temporary" | "remembered";
```

`storageIntent` is what the user asked for; `storageMode` is what is
established. Remembering requires the explicit `chooseRemembered()` action - it
is never implied by the existence of a draft.

`BrowserStorageState` contains `storageIntent`, `storageMode`, `persistence`
(`idle`, `saving`, `saved`, `saveFailed`, `clearing`, `clearFailed`; the
currently unused `unavailable` is also defined in `PERSISTENCE_KIND`),
`activeDraftId` and `storedDrafts` summaries.

`StoredDraft` is the durable record: `draftId`, `storageSchemaVersion`,
`concept`, `consentedAt`, `appVersion`; `photoRef` as `{ draftId } | null`, not
embedded bytes; `writerSessionId` and `writerRevision` as ownership metadata.
`StoredPhoto` is a sibling record with `draftId`, `bytes` and `mimeType`. Photos
are never serialised into draft JSON. `StoredDraftSummary` carries only
resume/delete metadata: identifiers, timestamps, question-set reference,
`hasPhoto`, `answerCount`, storage schema version - no names, answers or contact
details.

The coordinator exposes actions, not raw IndexedDB:

- `prepareNewDraft()` / `prepareImportedDraft(photo?)` start temporary drafts;
  import preservation reads the saved photo before reset and seeds it back, or
  aborts before reset when that read fails;
- `chooseRemembered()` opts in and returns whether persistence succeeded;
- `chooseTemporary()` withdraws consent, deletes the stored copy first and keeps
  in-memory work;
- `save(concept)` enqueues the supplied concept (temporary = successful no-op);
  a failed remembered write rejects so `SaveCoordinator` can retry it, and draft
  identity and consent commit only after the store write succeeds; automatic
  snapshot and revision decisions remain with `SaveCoordinator`;
- `settle()` waits for the ordered storage queue;
- `resumeStoredDraft(draftId)` loads a stored draft and photo;
- `discardStoredDraft(draftId)` deletes a non-active stored draft;
- `clearActiveStoredDraft()` clears the active stored copy after finish
  confirmation.

The active draft may not be deleted through the start-list action - that is a
contract error; use withdrawal or the finish flow. Failed writes and clears
surface as `saveFailed`/`clearFailed`. If IndexedDB is absent, no browser
storage coordinator is created: the wizard stays memory-only and omits the
persistence control rather than pretending remembering is possible.

### 3.1 IndexedDB schema

`src/constants/browser-storage.ts` fixes the physical schema:

- database `cv-maker-storage`, IndexedDB version `1`;
- object stores `drafts` and `photos`, both keyed by `draftId`;
- `BROWSER_STORAGE_SCHEMA_VERSION` is `2`, stored inside every draft record.

A draft save and its photo write are one IndexedDB transaction; either part
failing rolls back both. The first successful remembered write triggers a
best-effort `navigator.storage.persist()` where supported; a failed first write
does not commit draft identity or consume that request. The result is not shown
as a guarantee and never changes the storage mode. No cookie, localStorage or
sessionStorage is used - the source scan in `tests/conventions_test.ts` enforces
this.

### 3.2 Writer ownership and ordering

Every remembered record carries `writerSessionId` and a monotonically increasing
`writerRevision`. The write guard is the active tab-ownership status: once a tab
is handing over or has been taken over, `canWrite` is false and remembered
writes are rejected. There is no compare-and-swap reread; single-writer
exclusion is a hard requirement, not an optimisation. The operation queue is per
coordinator instance and preserves user-action order; timers cancelled before a
clear may not recreate the record.

## 4. Tab ownership contract 🔀

`src/types/browser-tabs.ts` and `src/constants/browser-tabs.ts` define one
active writer per origin. Lock and BroadcastChannel are both named
`cv-maker-active-session`.

| Status        | Meaning                                                       |
| ------------- | ------------------------------------------------------------- |
| `idle`        | no active wizard writer yet                                   |
| `writer`      | this tab owns the write session                               |
| `conflict`    | another tab is writer; this tab must choose                   |
| `browseOnly`  | read-only stored-draft browsing                               |
| `handingOver` | this tab is flushing/releasing after a takeover request       |
| `takenOver`   | this tab lost ownership and is read-only/warned               |
| `unsupported` | required Web Lock/BroadcastChannel primitives are unavailable |

The only messages are `{ type: "takeover", sessionId }` and
`{ type: "released", sessionId }`; stale messages from another session are
ignored.

A takeover waits for the old writer to release: at most 15 attempts × 100 ms
(1.5 s budget). Before releasing, the old writer flushes pending saves. Its
visible in-memory draft is not destroyed: the UI makes it inert and offers a
final PDF download of that visible stand, but further writes are blocked. An
explicit takeover without a pending activation keeps the new writer lock instead
of releasing it immediately. Choosing **Naar het beginscherm** then clears the
memory state. `browseOnly()` never claims the lock. Closing or crashing a writer
releases the Web Lock at browser level, after which another tab can complete an
explicit takeover. Unsupported primitives block active editing honestly - no
silent fallback to unsafe multi-writer behaviour.

## 5. Question-set compatibility contract 🔗

`src/types/question-compatibility.ts` classifies an imported or resumed draft
against the active set:

- `matching` - same question-set id and version;
- `sameSetDifferentVersion` - same id, different version, both versions carried;
- `unknownSet` - different id, carrying the imported and current ids.

Matching opens silently. A different version of the same set opens with an
informative notice. An unknown set is an explicit conflict: **Toch openen** or
**Annuleren**. Only after confirmation is the decoded draft adopted with the
current question-set metadata. Matching answers are visible by stable `qid`;
answers whose `qid` no longer exists remain preserved but are not rendered.
Cancelling discards the import. Imported browser drafts always start temporary
until the separate storage opt-in.

## 6. PDF, preview and export contracts 📄

The shared render path remains `renderPdf` in `src/pdf.ts`; preview and export
use the same bytes. Runtime adapters supply input/output differences:

- `PdfRenderPort.render(concept)` returns `RenderedPdf` bytes and page count;
- `ObjectUrls.create(bytes, mime)` returns a managed object URL and
  `ObjectUrls.revoke(url)` releases it;
- `PdfExportPort.exportPdf(concept)` returns `PdfExportResult | null`.

`PdfExportResult` has `pageCount`, a required `written` completion flag plus
optional `fileName` and `path`. `PdfExportPort.writesBeforeReturning` tells the
UI whether a successful export from that port is already written, so update copy
never promises an immediate refresh for a mere browser download. Desktop
supplies a native save-dialog adapter: confirmed save returns the real path and
`written: true`; cancellation returns `null`. Browser export uses the File
System Access save picker where available - the app writes bytes through the
file handle and knows success/cancellation. Where the picker is absent, the app
starts a blob download with `written: false` and honestly knows neither final
path nor completion. Because browsers can start that download asynchronously,
the fallback keeps the object URL for a bounded post-click grace period; the
grace period is not completion evidence.

Preview state in `src/types/ui/preview.ts` is `rendering`, `ready` or `failed`.
A ready preview owns an object URL and page count; preview bytes/URLs are
managed resources, not a second persistent copy.

## 7. Clear and finish action matrix ✅

| User action                        | In-memory draft | Stored copy                         | Preview/photo object URLs | Pending save timers |
| ---------------------------------- | --------------- | ----------------------------------- | ------------------------- | ------------------- |
| finish after confirmation          | cleared         | cleared when present                | released                  | cancelled/flushed   |
| close/exit without finishing       | cleared         | retained when explicitly remembered | released                  | settled or stopped  |
| withdraw remembering (`temporary`) | retained        | deleted first                       | retained                  | storage queue stops |
| delete non-active stored draft     | untouched       | deleted for that draft id           | untouched                 | untouched           |

Finish is destructive and separate from export; export never clears anything.
Finish is enabled only after a successful export of the current draft; editing
afterwards makes it stale and requires a fresh export. Finish itself does not
silently save a PDF. Browser exports/downloads that already left the app are
outside app control and are never claimed to be revoked.

PWA update activation is user-controlled, export-aware and storage-aware:

- the update notice is dismissible and never blocks the wizard;
- answers that are not in a successful export of the current draft are treated
  as unexported, even when browser storage also holds them;
- the notice offers **Pdf opslaan** for unexported answers where the runtime
  supports export;
- **Vernieuwen** with unexported answers first opens an explicit confirmation:
  save the PDF and refresh, refresh without saving, or cancel. A completed
  native/picker write refreshes immediately; a blob download first returns to
  the notice so the user can check the download before choosing refresh;
- activation first calls `saveNow()` and waits for the storage queue to settle
  before sending `SKIP_WAITING`.

The update does not delete user data; service-worker caches contain application
assets only. Browser storage can preserve a remembered draft, but the exported
PDF remains the reliable copy.

## 8. UI view-model contracts 🧩

Wizard props in `src/types/ui/wizard.ts` are narrow service bundles, not a broad
context object:

- `photo?: PhotoServices` - optional photo input/removal/rendering;
- `preview?: PreviewServices` - render port plus object-url owner;
- `exportServices?: ExportServices` - runtime export port plus current-draft
  export freshness;
- `finish?: FinishServices` - clear stored data plus completion callback;
- `storage?: StorageControlProps` - browser storage state and explicit
  remember/withdraw actions.

Desktop and browser can omit unsupported services without pretending the
capability exists. Dialog props are explicit and controlled; UI copy comes from
the active locale dictionary.

## 9. Version and compatibility contracts 🔖

Three versions are deliberately separate:

1. `QuestionSet.schemaVersion` / `ConceptFile.schemaVersion` - question and
   answer document schema (`src/constants/schema.ts`);
2. question-set content `id` + `version` - compatibility of the questions used
   for a draft;
3. `storageSchemaVersion` - the browser storage record schema.

They may not be used interchangeably. PDF attachments carry the question-set
reference and draft schema, not IndexedDB implementation details. The browser
storage version is recorded; there is no migration reader for pre-release
development records (no public browser release exists, so migration is out of
scope). Any future public schema change must add a tested migration or an honest
incompatibility path before release.

## 10. Transport and binary boundaries 🔗

Desktop bindings transport typed commands/results between webview and Deno.
Browser composition calls the same application/domain use cases directly. There
is no production `/api` endpoint and the built browser bundle is scanned for
`/api` references.

Photo and PDF bytes cross boundaries as bytes (`Uint8Array`) or managed object
URLs, never as base64-in-draft JSON. Desktop transport uses exact single-key
`{ __bytes: "<base64>" }` envelopes. User objects containing `__bytes` or
`__literal` are wrapped in a single-key `{ __literal: { ... } }` envelope so
their fields round-trip without being mistaken for transport metadata. Invalid
base64 raises the coded `invalid-transport-data` error.

The portable in-draft photo reference is `cv-photo:<file>`; desktop may
additionally expose a `file://` path for native integration, but exported PDFs
embed the bytes.

## 11. Resource ownership and lifecycle ♻️

- Preview and photo object URLs have one owner and are revoked on replacement,
  exit or finish; blob-download URLs use the bounded post-click grace period
  from §6.
- The browser photo port keeps memory-only bytes unless remembering is active;
  it is not a hidden persistent cache.
- Timers, subscriptions, BroadcastChannel listeners and Web Lock handles are
  disposed with their coordinator/component.
- Boot and service-worker callbacks check active or mounted state before
  applying late results; cleanup invalidates those callbacks first.
- A persisted `pageshow` after bfcache restoration refreshes the stored-draft
  index; it does not silently mutate the active draft.
- `beforeunload` is only a best-effort warning/flush hook. Durability comes from
  normal debounced and explicit saves.

## 12. Non-goals ⚠️

These contracts deliberately do not provide:

- multi-device synchronisation or accounts;
- server-side CV processing or a backend API;
- simultaneous multi-writer editing;
- storage persistence guarantees beyond what the browser grants;
- revocation of downloads/files after they leave the app;
- organisation-portal authentication or authorisation;
- automatic migration of pre-release development drafts.

## 13. Remaining verification boundary 🧪

The contracts are implemented and covered by the automated/local evidence in
[pwa-verification.md](pwa-verification.md). What remains open is not a contract
change but external proof: real browser/device behaviour, installed- PWA update
behaviour, real hosting headers/origin, native Windows WebView2 behaviour and
signed/notarised release execution.
