# Contracts for desktop and browser

_**Status: as-built in repository scope.** This document describes the contracts
that exist in the current code. Privacy rules and user-visible promises are in
[privacy-and-storage.md](privacy-and-storage.md); runtime placement is in
[pwa-architecture.md](pwa-architecture.md); evidence and remaining external
checks are in [pwa-verification.md](pwa-verification.md)._

The authoritative types live in `src/types/`; comparable strings live in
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
- There is deliberately **no single broad `RuntimeCapabilities` object** in the
  implementation. Capabilities are expressed by runtime composition: desktop
  receives native save/photo/storage services; browser receives browser storage,
  object-url, render and download services. Optional services are nullable in
  the UI props instead of being guessed from user agents.

## 2. Session controller contract

`src/types/application.ts` defines the active-session boundary:

```ts
interface SessionSnapshot {
  revision: number;
  questions: QuestionSet;
  concept: ConceptFile | null;
  stepIndex: number;
}
```

`revision` increments monotonically for controller changes. Components may use
it to recognise stale asynchronous work; answers, photos and PDF bytes may not
be logged. `concept` is the active in-memory draft. `stepIndex` is the active
wizard step.

The controller surface is intentionally small:

- `snapshot()` returns the immutable current snapshot;
- `subscribe(listener)` returns an unsubscribe function;
- `startNewConcept()` creates a draft for the active question set;
- `adoptConcept(concept)` replaces the active draft (used for resume/import);
- `clearConcept()` removes only the in-memory draft;
- `setAnswer(qid, value)` and `removeAnswer(qid)` mutate the draft through the
  domain draft operations;
- `goToStep(stepIndex)` changes the visible step.

The controller does not save by itself. `SaveCoordinator`
(`src/application/save-coordinator.ts`) observes changes, debounces for 400 ms,
flushes on accepted step changes, orders asynchronous saves through a queue and
can be explicitly flushed with `saveNow()`.

## 3. Browser storage contract

`src/types/browser-storage.ts` is the authoritative contract. Browser storage
has separate intent and mode:

```ts
type StorageIntent = "temporary" | "remembered";
type StorageMode = "temporary" | "remembered";
```

`storageIntent` is what the user asked for; `storageMode` is what is currently
established. Remembering is therefore never implied by the existence of a draft:
it requires the explicit `chooseRemembered()` action.

`BrowserStorageState` contains:

- `storageIntent` and `storageMode`;
- `persistence` (`idle`, `saving`, `saved`, `saveFailed`, `clearing` or
  `clearFailed`; `PERSISTENCE_KIND` also defines the currently unused
  `unavailable` state);
- `activeDraftId`;
- `storedDrafts` summaries for the start screen.

`StoredDraft` is the durable record:

- `draftId`, `storageSchemaVersion`, `concept`, `consentedAt`, `appVersion`;
- `photoRef` as `{ draftId } | null`, not embedded photo bytes;
- `writerSessionId` and `writerRevision` as ownership/ordering metadata.

`StoredPhoto` is a sibling record with `draftId`, `bytes` and `mimeType`. Photos
are never serialised into draft JSON. `StoredDraftSummary` contains only
metadata needed for resume/delete: identifiers, timestamps, question-set
reference, `hasPhoto`, `answerCount` and storage schema version — no names,
answers or contact details.

The browser storage coordinator exposes actions rather than direct IndexedDB
operations:

- `prepareNewDraft()` / `prepareImportedDraft()` start temporary drafts;
- `chooseRemembered()` opts in and returns whether persistence succeeded;
- `chooseTemporary()` withdraws consent, deletes the stored copy first and keeps
  in-memory work;
- `saveNow()` enqueues a persistence attempt (a temporary draft is a successful
  no-op);
- `settle()` waits for the ordered browser-storage queue;
- `resumeStoredDraft(draftId)` loads a stored draft and photo;
- `discardStoredDraft(draftId)` deletes a non-active stored draft;
- `clearActiveStoredDraft()` clears the active stored copy after the finish
  confirmation.

The active draft may not be deleted through the start-list action; that
combination is a contract error. The user must use withdrawal or the finish flow
for an active draft.

Failed writes and clears are surfaced through `saveFailed`/`clearFailed`. If
IndexedDB itself is absent, the composition creates no browser storage
coordinator: the wizard remains memory-only and omits the persistence control
rather than silently pretending that remembering is possible.

### 3.1 IndexedDB schema

`src/constants/browser-storage.ts` fixes the physical schema:

- database `cv-maker-storage`, IndexedDB version `1`;
- object stores `drafts` and `photos`, both keyed by `draftId`;
- `BROWSER_STORAGE_SCHEMA_VERSION` is currently `2` and is stored inside every
  draft record.

A draft save and its photo write are one IndexedDB transaction. If either part
fails, both roll back. The first successful remembered write triggers a best-
effort `navigator.storage.persist()` request when the browser supports it. The
boolean result is not shown as a guarantee and never changes the storage mode.
There is no cookie, localStorage or sessionStorage use; the source scan in
`tests/conventions_test.ts` enforces this boundary.

### 3.2 Writer ownership and ordering

Every remembered record carries the `writerSessionId` and monotonically
increasing `writerRevision` of the writer that produced it. The current write
guard is the active tab-ownership status: once a tab is handing over or has been
taken over, `canWrite` is false and further remembered writes are rejected. The
coordinator does not perform a compare-and-swap reread of the stored record;
single-writer exclusion is therefore a hard requirement, not an optimisation.
The operation queue is per coordinator instance and preserves user-action order;
timers cancelled before a clear may not recreate the record afterwards.

## 4. Tab ownership contract

`src/types/browser-tabs.ts` and `src/constants/browser-tabs.ts` define one
active writer per origin. The lock and BroadcastChannel are both named
`cv-maker-active-session`.

Statuses are:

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
`{ type: "released", sessionId }`. Stale messages from another session are
ignored.

A takeover waits for the old writer to release: at most 15 attempts with 100 ms
between attempts (`BROWSER_TAB_TAKEOVER_ATTEMPTS` and
`BROWSER_TAB_TAKEOVER_DELAY_MS`, a 1.5 second nominal budget). Before releasing,
the old writer flushes pending saves. Its visible in-memory draft is not
destroyed during handover: the UI makes it inert and offers a final PDF download
of that visible stand, but further writes are blocked. Choosing **Naar het
beginscherm** then clears the memory state. `browseOnly()` never claims the
lock. Closing or crashing a writer releases the Web Lock at browser level, after
which another tab can complete an explicit takeover. Unsupported primitive
combinations block active editing honestly; they do not silently fall back to
unsafe multi-writer behaviour.

## 5. Question-set compatibility contract

`src/types/question-compatibility.ts` classifies an imported or resumed draft
against the active set:

- `matching` — same question-set id and version;
- `sameSetDifferentVersion` — same id, different version, carrying both version
  numbers;
- `unknownSet` — different id, carrying the imported and current ids.

A matching set opens silently. A different version of the same set opens with an
informative notice. An unknown set is an explicit conflict: the user chooses
**Toch openen** or **Annuleren**. Only after confirmation is the decoded draft
adopted with the current question-set metadata. Matching answers are visible by
stable `qid`; answers whose `qid` no longer exists remain preserved in the draft
but are not rendered in the wizard or CV. Cancelling discards the decoded
import. Imported browser drafts always start temporary until the separate
storage opt-in.

## 6. PDF, preview and export contracts

The shared render path remains `renderPdf` in `src/pdf.ts`; preview and export
use the same bytes. Runtime adapters supply input/output differences:

- `PdfRenderPort.render(concept)` returns `RenderedPdf` bytes and page count;
- `ObjectUrls.create(bytes, mime)` returns a managed object URL and
  `ObjectUrls.revoke(url)` releases it;
- `PdfExportPort.exportPdf(concept)` returns `PdfExportResult | null`.

`PdfExportResult` has `pageCount` plus optional `fileName`, `path` and `written`
fields. Desktop supplies a native save-dialog adapter: a confirmed save returns
the real path; cancellation returns `null`. Browser export uses the File System
Access save picker where available. There the app writes bytes through the file
handle and knows success/cancellation. Where the picker is absent, the app
starts a blob download and honestly does not know the final path or completion
outcome.

Preview state in `src/types/ui/preview.ts` is `rendering`, `ready` or `failed`.
A ready preview owns an object URL and page count. Preview bytes/URLs are
managed resources, not a second persistent copy of the document.

## 7. Clear and finish action matrix

| User action                        | In-memory draft | Stored copy                         | Preview/photo object URLs | Pending save timers |
| ---------------------------------- | --------------- | ----------------------------------- | ------------------------- | ------------------- |
| finish after confirmation          | cleared         | cleared when present                | released                  | cancelled/flushed   |
| close/exit without finishing       | cleared         | retained when explicitly remembered | released                  | settled or stopped  |
| withdraw remembering (`temporary`) | retained        | deleted first                       | retained                  | storage queue stops |
| delete non-active stored draft     | untouched       | deleted for that draft id           | untouched                 | untouched           |

Finish is destructive and therefore separate from export. Export never clears
anything. The finish button is enabled only after a successful export of the
current draft; editing afterwards makes that export stale and requires a fresh
export. Finish itself does not silently save a PDF. Browser exports/downloads
that already left the app are outside app control and are never claimed to be
revoked.

PWA update activation is storage-aware: **Vernieuwen** first calls `saveNow()`
and then waits for the storage operation queue to settle before sending
`SKIP_WAITING`. The update does not delete user data; service-worker caches
contain application assets only.

## 8. UI view-model contracts

The wizard props in `src/types/ui/wizard.ts` are narrow service bundles rather
than a broad context object:

- `photo?: PhotoServices` — optional photo input/removal/rendering services;
- `preview?: PreviewServices` — render port plus object-url owner;
- `exportServices?: ExportServices` — runtime export port;
- `finish?: FinishServices` — clear stored data plus completion callback;
- `storage?: StorageControlProps` — browser storage state and explicit
  remember/withdraw actions.

Desktop and browser can therefore omit unsupported services without pretending
that the capability exists. Dialog props are explicit and controlled; UI copy
remains Dutch and is grouped in constants files for later extraction.

## 9. Version and compatibility contracts

Three versions are deliberately separate:

1. `QuestionSet.schemaVersion` / `ConceptFile.schemaVersion` — the question and
   answer document schema (`src/constants/schema.ts`);
2. question-set content `id` + `version` — compatibility of the questions used
   for a draft;
3. `storageSchemaVersion` — the browser storage record schema.

They may not be used interchangeably. PDF attachments carry the question-set
reference and draft schema, not IndexedDB implementation details. The browser
storage version is recorded but there is no migration reader for pre-release
development records; because no public browser release exists, migration of
those records is explicitly out of scope. Any future public schema change must
add a tested migration or an honest incompatibility path before release.

## 10. Transport and binary boundaries

Desktop bindings transport typed commands/results between the webview and Deno.
Browser composition calls the same application/domain use cases directly. There
is no production `/api` endpoint and the built browser bundle is scanned for
`/api` references.

Photo and PDF bytes cross boundaries as bytes (`Uint8Array`) or managed object
URLs, never as base64-in-draft JSON. The portable in-draft photo reference is
`cv-photo:<file>`; desktop may additionally expose a `file://` path for native
integration, but exported PDFs embed the bytes.

## 11. Resource ownership and lifecycle

- Object URLs have one owner and are revoked on replacement, exit or finish.
- The browser photo port keeps memory-only photo bytes unless remembering is
  active; it is not a hidden persistent cache.
- Timers, subscriptions, BroadcastChannel listeners and Web Lock handles are
  disposed when their coordinator/component is disposed.
- A persisted `pageshow` after bfcache restoration refreshes the stored-draft
  index; it does not silently mutate the active draft.
- `beforeunload` is only a best-effort warning/flush hook. Durability comes from
  normal debounced and explicit saves, not from relying on unload delivery.

## 12. Non-goals

These contracts deliberately do not provide:

- multi-device synchronisation or accounts;
- server-side CV processing or a backend API;
- simultaneous multi-writer editing;
- storage persistence guarantees beyond what the browser grants;
- revocation of downloads/files after they leave the app;
- organisation-portal authentication or authorisation;
- automatic migration of pre-release development drafts.

## 13. Remaining verification boundary

The contracts above are implemented and covered by the automated/local evidence
described in [pwa-verification.md](pwa-verification.md). What remains open is
not a contract change but external proof: real browser/device behaviour,
installed-PWA update behaviour, real hosting headers/origin, native Windows
WebView2 behaviour and signed/notarised release execution.
