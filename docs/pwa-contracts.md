# Contracts for desktop and browser — design

🚧 _**Status: design for phase 0, nothing built yet.** These contracts describe
what will be built; they are not a description of the current code. Product code
follows only after separate D0 approval. Current architecture:
[architecture.md](architecture.md). Privacy rules:
[privacy-and-storage.md](privacy-and-storage.md); migration order:
[ui-migration.md](ui-migration.md); execution:
[pwa-execution.md](pwa-execution.md)._

**Legend:** 🎯 goal · ✅ decided · ❓ open decision · ⚠️ caveat/honest limit ·
🚧 not built yet · 🔒 privacy · 📦 distribution · 🧪 verification · 🧩
architecture

This document is the source of truth for the boundaries between UI, application,
runtime and domain. Do not implement a deviating contract in a work package. If
a work package hits a gap, this document is updated and reviewed first.

## 1. Separation of responsibilities 🧩

```mermaid
flowchart TD
    A["Preact components<br/>read SessionSnapshot + ViewModel<br/>call limited UI actions"] --> B["Application controller<br/>owns session, draft, save status,<br/>async generations"]
    B --> C["RuntimeServices<br/>browser- or desktop-specific<br/>implementation"]
    C --> D["Shared domain<br/>questions, validation, JSON Resume,<br/>PDF bytes and PDF attachments"]
```

- Components keep no copy of the draft as a second source of truth.
- The application controller knows no Preact, DOM, file paths or IndexedDB.
- RuntimeServices know no wizard navigation or field validation.
- Domain code knows no Deno filesystem, browser storage or rendering framework.

## 2. RuntimeCapabilities

Capabilities describe honestly what a runtime can do. The UI uses them to pick
text and available actions, not to guess implementation details.

```ts
type RuntimeCapabilities = {
  kind: "browser" | "desktop";
  persistentConceptStorage: boolean;
  nativeWindowControls: boolean;
  filesystemExport: boolean;
  nativeSaveDialog: boolean;
  savePicker: boolean;
  browserDownload: boolean;
  downloadOutcomeKnown?: boolean;
  questionEditor: boolean;
  installablePwa: boolean;
  storagePersistenceRequest: boolean;
  fileSystemAccessApi: boolean;
};
```

Example interpretation:

| Capability                 | Browser release 1                                          | Desktop                                            |
| -------------------------- | ---------------------------------------------------------- | -------------------------------------------------- |
| `persistentConceptStorage` | `true` when IndexedDB available, else `false`              | `true`                                             |
| `nativeWindowControls`     | `false`                                                    | `true`                                             |
| `filesystemExport`         | `false`                                                    | `true`                                             |
| `nativeSaveDialog`         | `false`                                                    | `true` — via bindings, defaults to OS Downloads ✅ |
| `savePicker`               | `true` Chromium-only¹; `false` in Safari/Firefox (opposed) | `false` (native dialog instead)                    |
| `browserDownload`          | `true`                                                     | `false`                                            |
| `downloadOutcomeKnown`     | `false` for blob downloads; `true` via picker¹             | `true`; absent where no download channel exists    |
| `questionEditor`           | `false`                                                    | `true`                                             |
| `installablePwa`           | browser-dependent                                          | `false`                                            |

¹ Chromium scope for `showSaveFilePicker`: Chrome/Edge desktop and Android
Chrome 132+. The picker path knows its outcome because the app writes the bytes
through the file handle itself.

⚠️ Capabilities are no proof of success. They only determine which control is
sensible. Outcome tracking stays separate.

## 3. Session snapshot

The application controller publishes one immutable snapshot. Components receive
a view model derived from it; they never mutate the snapshot.

```ts
type SessionSnapshot = {
  revision: number;
  questions: QuestionSet;
  concept: ConceptFile | null;
  stepIndex: number;
  storageIntent: "temporary" | "remembered";
  storageMode: "temporary" | "remembered";
  persistence: PersistenceStatus;
  storedDrafts: StoredDraftSummary[];
  compatibility: QuestionCompatibility;
  photo: PhotoSessionState;
  preview: PreviewState;
  exportState: ExportState;
  lifecycle: LifecycleState;
};
```

### 3.1 Meaning per field

| Field           | Meaning                                                                                                                                   |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `revision`      | Monotonically increasing integer; every snapshot change bumps it. Async results with an older revision may not overwrite a newer session. |
| `questions`     | The actively used question set. In browser release 1, the default set.                                                                    |
| `concept`       | The active draft in memory, or `null` after finish/clear.                                                                                 |
| `stepIndex`     | Current wizard step, derived from `ui.lastStepId` where needed.                                                                           |
| `storageIntent` | The user's storage intent for this draft; see §4.1.                                                                                       |
| `storageMode`   | The established storage status of this draft; see §4.1.                                                                                   |
| `persistence`   | The last persistence outcome; see §4.                                                                                                     |
| `storedDrafts`  | Non-privacy-sensitive summaries of stored drafts for resume/delete.                                                                       |
| `compatibility` | Relation between draft and active question set.                                                                                           |
| `photo`         | Temporary photo reference and error status; no second copy of bytes as render state.                                                      |
| `preview`       | Preview status, page count and error; bytes/URLs are managed resources.                                                                   |
| `exportState`   | Last export attempt and honest result.                                                                                                    |
| `lifecycle`     | Screen/close status where the runtime supports it.                                                                                        |

`revision` is not user information and may be logged. Answers, photo bytes and
PDF bytes must never end up in logs. 🔒

### 3.2 Session substates

The substate types are compact and implementable — consistent with §4 and §7,
not an exhaustive model of every conceivable UI state.

```ts
type PhotoSessionState =
  | { kind: "none" }
  | { kind: "present"; mimeType: string; byteSize: number; objectUrl: string }
  | { kind: "invalid"; message: string };
```

`objectUrl` is a managed resource (§12), not a second copy of the bytes. The
bytes themselves live in the controller, not in the snapshot.

```ts
type PreviewState =
  | { kind: "empty" }
  | { kind: "rendering"; sinceRevision: number }
  | { kind: "ready"; objectUrl: string; pageCount: number; forRevision: number }
  | { kind: "failed"; message: string; retriable: boolean };
```

`forRevision` ties the preview to the draft revision it was rendered for; a
`ready` older than the current revision is visually stale and must not be
presented as current.

```ts
type ExportState =
  | { kind: "none" }
  | { kind: "exporting"; startedAt: string }
  | { kind: "done"; result: ExportResult; at: string }
  | { kind: "failed"; error: AppError };
```

`done` means the runtime export action has finished, not that a browser download
completed — see §10.1. ⚠️

```ts
type LifecycleState =
  | { kind: "active" }
  | { kind: "closing"; needsConfirmation: boolean }
  | { kind: "importConflict"; compatibility: QuestionCompatibility }
  | { kind: "empty" };
```

`importConflict` is the lifecycle expression of the privacy state
`IMPORT_CONFLICT` (§4.2): the wizard is not yet open and the user must choose
explicitly. `empty` corresponds to `EMPTY`: no active draft.

## 4. Storage and error statuses

```ts
type PersistenceStatus =
  | { kind: "unavailable"; reason: string }
  | { kind: "idle" }
  | { kind: "saving"; startedAt: string }
  | { kind: "saved"; savedAt: string }
  | { kind: "saveFailed"; message: string; retriable: boolean }
  | { kind: "clearing" }
  | { kind: "clearFailed"; message: string };
```

### 4.1 Three separate storage quantities 🔒

1. **Storage intent (`storageIntent`)** — what the user chose for this draft:
   `"temporary"` (default) or `"remembered"`. Visible as soon as they choose,
   but establishes no storage status by itself.
2. **Established storage status (`storageMode`)** — what factually holds. A
   draft is `"remembered"` only once the first write has **succeeded**. Until
   then the status is `"temporary"`, even if the intent is already
   `"remembered"`.
3. **Last persistence outcome (`persistence`)** — result of the last write or
   clear operation, including in-flight and failed attempts.

Consequences:

- A failed first write leaves `storageMode` `"temporary"` with a visible storage
  error (`saveFailed`); `storageIntent` stays `"remembered"` visibly so the user
  keeps their choice, but the status is not established. The user can retry,
  export or continue without storage (intent back to `"temporary"`).
- A success message for remembering may appear only once `storageMode` has
  become `"remembered"` — after a successful write.
- A message that a stored copy is gone may appear only after successful
  deletion.
- On `saveFailed` in an already established `"remembered"` status, the in-memory
  draft survives and no success claim is ever shown.
- On `clearFailed` the session is not presented as safely closed. The UI names
  explicitly what could not be removed.
- Missing browser storage is `unavailable` — not consent, not success.

### 4.2 Translation table: privacy states ↔ contract vocabulary

The privacy state machine (`docs/privacy-and-storage.md` §4) speaks in states;
this contract speaks in field combinations:

| Privacy state                   | `storageIntent` | `storageMode`  | `persistence`          | Note                                                         |
| ------------------------------- | --------------- | -------------- | ---------------------- | ------------------------------------------------------------ |
| `TEMPORARY`                     | `"temporary"`   | `"temporary"`  | `idle`                 | Default state; no write in flight or required.               |
| `TEMPORARY` with storage error  | `"remembered"`  | `"temporary"`  | `saveFailed`           | First write failed; intent visible, status not established.  |
| `SAVING`                        | `"remembered"`  | `"temporary"`  | `saving` (first write) | Transient; atomic first write in flight.                     |
| `REMEMBERED`                    | `"remembered"`  | `"remembered"` | `saved` or `idle`      | First write succeeded; subsequent writes are debounce saves. |
| `REMEMBERED` with storage error | `"remembered"`  | `"remembered"` | `saveFailed`           | Follow-up write failed; stored copy is stale but present.    |
| `CLEARING`                      | `"remembered"`  | `"remembered"` | `clearing`             | Transient; delete of the stored copy in flight.              |
| `CLEARING` failed               | `"remembered"`  | `"remembered"` | `clearFailed`          | Copy not deleted; no false safety.                           |
| `IMPORT_CONFLICT`               | `"temporary"`   | `"temporary"`  | `idle`                 | Not a storage state but an import choice; see §6.            |
| `EMPTY`                         | —               | —              | `idle`                 | `concept` is `null`; no active session.                      |

Combinations absent from this table (e.g. `storageIntent: "temporary"` with
`storageMode: "remembered"`) are invalid and must not occur in the controller.

## 5. Draft and photo information

`ConceptFile` from `src/types/session.ts` remains the fixed data contract for
answers. The migration adds no personal data to URLs, logs or the service
worker.

```ts
type StoredDraftSummary = {
  draftId: string;
  questionSetId: string;
  questionSetVersion: number;
  createdAt: string;
  updatedAt: string;
  hasPhoto: boolean;
  answerCount: number;
  storageSchemaVersion: number;
};
```

`draftId` is a stable, randomly generated identification per stored draft (e.g.
a UUID). It contains no content and does not change during the draft's lifetime.
`StoredDraftSummary` deliberately contains no name, email address or other
answers — the start screen can offer resume without showing identity data on a
shared screen. 🔒

✅ Release 1 has **one active draft per origin** (single-writer, decided D0-01),
but multiple stored drafts can coexist. Each stored draft is individually
resumable and deletable via its `draftId`.

```ts
type StoredDraft = {
  draftId: string;
  storageSchemaVersion: number;
  concept: ConceptFile;
  photoRef: { draftId: string } | null;
  consentedAt: string;
  appVersion: string;
  writerSessionId: string | null;
  writerRevision: number;
};
```

- `consentedAt` — when the user chose remembering for this draft (ISO-8601), per
  the consent-metadata minimality in `docs/privacy-and-storage.md` §2.
- `appVersion` — the app version in which consent was given.
- `photoRef` — logical reference to this draft's separately stored photo record
  (the key in the `photos` store, equal to the `draftId`); `null` when there is
  no photo. The photo bytes themselves are not in the draft record. ✅
  (provisionally settled plumbing: separate record per draft)
- `writerSessionId` — random id of the tab session that performed the write;
  `null` only for records written before writer coordination or outside the
  coordinated browser runtime. It is not a person, device or account identifier.
- `writerRevision` — a monotonically increasing storage-write revision for this
  draft. Resuming continues from the stored number, so later writes never reuse
  or lower it even though a newly resumed controller has its own memory
  revision. The runtime uses the pair with `writerSessionId` to reject stale
  writes honestly. Storage schema version 2 starts this metadata.

```ts
type StoredPhoto = {
  draftId: string;
  bytes: Uint8Array;
  mimeType: string;
};
```

### 5.1 Key structure and atomicity (browser)

Browser storage uses one IndexedDB database with two object stores:

- `drafts` — key: `draftId`; value: `StoredDraft` without photo bytes.
- `photos` — key: `draftId`; value: `StoredPhoto`. One physically separate
  record per draft, keeping draft lists and metadata light.

The **first write** of a remembered draft — draft record, photo record (if
present) and consent metadata — happens in **one atomic IndexedDB transaction**
across both object stores. No draft record without consent metadata or
half-written photo can arise: the transaction commits fully or not at all. Only
when it commits is the `remembered` status established (§4.1). Follow-up writes
use the same transaction shape once the photo changes too; pure answer writes
may use a transaction over `drafts` only.

Clearing a draft removes both records, likewise in one transaction across both
stores.

### 5.2 Desktop mapping

On desktop the runtime maps the same contract onto the existing file storage:

- `drafts` record → one `.concept.json` file per draft in the app data
  directory, written atomically via temp file plus rename (existing pattern in
  `src/store/concept.ts`).
- `photos` record → that draft's photo file (existing pattern in
  `src/store/photos.ts`), linked via the same `draftId`.
- Consent metadata (`consentedAt`, `appVersion`) is embedded in the draft file
  itself.

Filesystems have no transaction across two files. The desktop adapter therefore
writes the photo first, then the draft file; an orphaned photo without a draft
file is harmless and is removed by the cleanup rule: at startup the desktop
runtime deletes photo files that no existing draft file references. The contract
order and recovery rules are thus explicit rather than implicit.

On desktop the runtime may use the existing safe file reference, but the
controller talks about photo input rather than file paths in both cases.

## 6. Question-set compatibility

```ts
type QuestionCompatibility =
  | { kind: "matching" }
  | {
    kind: "sameSetDifferentVersion";
    usedVersion: number;
    currentVersion: number;
  }
  | { kind: "unknownSet"; usedId: string; currentId: string };
```

✅ Rules for release 1 (decided, no longer open):

- `matching` opens the standard wizard without notice.
- `sameSetDifferentVersion` proceeds with the **current** question set: answers
  are retained per `qid`, the wizard opens normally and the user sees a visible
  **informative** notice that the question set was updated. Not a conflict, no
  choice required, no data loss — answers persist per qid even for qids absent
  in the new version (Datamodel §7.2).
- `unknownSet` leads to `IMPORT_CONFLICT`: an explicit user choice (continue
  with the default set on qid match, or abort) and **never** silent data loss.
  The app does not open the wizard as if everything is supported. Exact UI text
  is fixed in phase 3/5; silently dropping answers is forbidden.
- Browser release 1 implements no central or custom question sets.

## 7. Application actions

The UI calls named actions. This document fixes the contract shapes and the
named action set as part of D0; detailed implementation (exact signatures in
`src/types/ui/`) follows in the implementation phases.

### Draft and questions

| Action                            | Intent                                                         |
| --------------------------------- | -------------------------------------------------------------- |
| `startNewConcept()`               | Start a new temporary draft.                                   |
| `listStoredDrafts()`              | Fetch summaries of all stored drafts for the start screen.     |
| `resumeStoredDraft(draftId)`      | Load the stored draft with this id into memory.                |
| `discardStoredDraft(draftId)`     | Delete only the stored copy of that draft, after confirmation. |
| `importPdf(bytes)`                | Read a PDF locally and open it as a temporary draft.           |
| `setAnswer(qid, value, context?)` | Change an answer in memory.                                    |
| `goToStep(stepIndex)`             | Change wizard step and update `lastStepId`.                    |

### Photo and preview

| Action                         | Intent                                                                              |
| ------------------------------ | ----------------------------------------------------------------------------------- |
| `choosePhoto(bytes, mimeType)` | Put a photo into the in-memory session, replacing stale preview/storage references. |
| `removePhoto()`                | Remove photo reference and its stored copy if storage is active.                    |
| `renderPreview()`              | Generate PDF bytes for the same draft revision.                                     |
| `discardPreview()`             | Release preview resources without clearing the draft.                               |

### Saving, export and clearing

| Action               | Intent                                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------------------------- |
| `chooseRemembered()` | Enable explicit remembering for this draft; confirm only after successful first write.                    |
| `chooseTemporary()`  | After confirmation, delete the active draft's stored copy and continue in memory.                         |
| `saveNow()`          | Only when remembering is established: write the current permitted state; in temporary mode it is a no-op. |
| `exportPdf()`        | Generate the PDF and offer it to the runtime exporter without clearing.                                   |
| `finishSession()`    | After explicit user confirmation ("I am done"): clear everything — see §7.1.                              |
| `clearSession()`     | End the in-memory session without deleting the stored copy — see §7.1.                                    |

### Tab ownership

| Action                          | Intent                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------ |
| `detectActiveSessionConflict()` | During boot, expose an already-held origin write lock without claiming it.                       |
| `claimActiveSession()`          | Claim the single writing session before starting, resuming, importing or deleting stored drafts. |
| `takeOverActiveSession()`       | Ask the current writer to flush and release, then claim ownership for this tab.                  |
| `browseStoredDraftsOnly()`      | Show stored-draft metadata without editing, deleting or resuming while another tab is active.    |
| `releaseActiveSession()`        | Release write ownership when the editing session ends; browser close/crash also releases it.     |

A takeover is complete only after the old writer's pending save chain and the
browser storage operation queue have finished. The takeover retry budget is 1.5
seconds (15 attempts at 100 ms); a timeout is an honest failure and never moves
ownership. The losing tab becomes read-only/warned; it may export the visible
state but may not mutate the session or browser storage.

Central clears cancel the pending debounce before the clear is enqueued.
Already-started writes are not cancelled mid-transaction; they remain ordered
before the clear, and no later timer may recreate the cleared record.

PWA update activation is a storage-aware action: clicking **Vernieuwen** first
flushes the save coordinator and waits until the browser-storage operation queue
settles. Only then may the waiting service worker receive `SKIP_WAITING`. A
failed write does not block the update after the transaction itself has
finished; the existing honest save-failure state remains visible in the old or
reloaded session.

### 7.1 Clear actions: action-effect matrix

The four actions with clearing effect have sharp, non-overlapping
responsibilities:

| Action                        | In-memory draft and answers | Stored copy (draft+photo+consent) | Preview/photo resources (blob URLs, bytes) | Pending saves/timers | Download/export     |
| ----------------------------- | --------------------------- | --------------------------------- | ------------------------------------------ | -------------------- | ------------------- |
| `finishSession()`             | cleared                     | cleared (if present)              | revoked/released                           | cancelled            | outside app control |
| `clearSession()`              | cleared                     | **retained**                      | revoked/released                           | cancelled            | outside app control |
| `discardStoredDraft(draftId)` | untouched¹                  | cleared for that id               | untouched                                  | untouched            | untouched           |
| `chooseTemporary()`           | retained, work continues    | cleared (active draft)            | retained                                   | stopped for storage  | untouched           |

¹ If `discardStoredDraft` hits the id of the actively loaded draft, that is a
contract error: for the active draft the user uses `chooseTemporary()` or
`finishSession()`. The controller refuses the combination.

- **`finishSession()`** — the only action cleaning up everything; requires the
  finish-flow confirmation (privacy §4.3); ends in `EMPTY`.
- **`clearSession()`** — ends in-memory work only ("close without clearing"); a
  remembered draft stays resumable; never deletes a stored copy.
- **`discardStoredDraft(draftId)`** — stored data only, from the start screen,
  for non-loaded drafts; touches no memory.
- **`chooseTemporary()`** — withdrawal for the active draft: copy gone, work
  stays. Failed deletion means `clearFailed` without false safety (§4).

⚠️ None of the actions claims anything about downloads: a started or completed
download always stays outside app control and is never "taken back".

Actions return a result object, not a boolean hiding multiple outcomes:

```ts
type ActionResult =
  | { ok: true }
  | { ok: false; error: AppError };
```

## 8. Error semantics

```ts
type AppError = {
  code: string;
  message: string;
  retriable: boolean;
  details?: Record<string, string>;
};
```

- `code` is stable and lives in `src/constants/` or a derived constants object;
  users see only the Dutch `message` (UI stays Dutch until a later i18n phase;
  new UI strings are structured for future extraction).
- `details` never contains answers, photo bytes, PDF bytes or full file content.
  🔒
- Library errors are translated at the domain or runtime boundary. Components do
  not inspect English library errors.
- Unexpected errors get a generic message and may carry only non-sensitive
  diagnostic metadata.

Proposed error codes:

| Code                   | Meaning                                                                       |
| ---------------------- | ----------------------------------------------------------------------------- |
| `storage-unavailable`  | The chosen runtime has no usable persistent storage.                          |
| `storage-write-failed` | Writing draft or photo failed.                                                |
| `storage-clear-failed` | Deleting stored data failed.                                                  |
| `storage-corrupt`      | Stored data has no valid shape.                                               |
| `pdf-invalid`          | The file is not a valid PDF for this app.                                     |
| `pdf-unsupported`      | The PDF is valid but unsuitable as an editable CV-Maker PDF.                  |
| `pdf-render-failed`    | Generating a PDF failed.                                                      |
| `photo-invalid`        | Photo has a disallowed type or size.                                          |
| `runtime-unavailable`  | A required browser/desktop capability is missing.                             |
| `export-cancelled`     | The user cancelled the save dialog; nothing was written and nothing is wrong. |

## 9. Domain contracts

### 9.1 Rendering PDF

```ts
renderCvPdf(input: RenderPdfInput): Promise<RenderedPdf>

type RenderPdfInput = {
  concept: ConceptFile;
  questions: QuestionSet;
  photo: { bytes: Uint8Array; mimeType: string } | null;
};
```

The function delivers bytes and page count (`RenderedPdf` from
`src/types/session.ts`). It reads no desktop store, IndexedDB or DOM itself and
writes nowhere.

### 9.2 Importing PDF

```ts
decodeCvPdf(bytes: Uint8Array): Promise<DecodedCvPdf>

type DecodedCvPdf = {
  concept: ConceptFile;
  photo: { bytes: Uint8Array; mimeType: string } | null;
};
```

The function does not adopt the photo into a storage layer. The runtime decides
later how photo and draft enter the session. An imported draft is **never
automatically remembered**; it always follows the temporary regime until the
user explicitly chooses remembering. 🔒

Validation keeps extending existing rights: correct envelope, schema version,
complete draft, file size and realistic resource limits. Content from the PDF is
never rendered as HTML.

### 9.3 Answers and questions

`setAnswer` uses the existing `qid` contracts. The application controller
applies `meta.updatedAt` and `ui.lastStepId`; components do not write that
metadata themselves. Answer validation is pure logic and stays separate from
field components.

## 10. RuntimeServices

```ts
type RuntimeServices = {
  capabilities: RuntimeCapabilities;
  loadInitialState(): Promise<InitialRuntimeState>;
  listStoredDrafts(): Promise<StoredDraftSummary[]>;
  loadStoredDraft(draftId: string): Promise<StoredDraft | null>;
  saveStoredDraft(draft: StoredDraft, photo: StoredPhoto | null): Promise<void>;
  clearStoredDraft(draftId: string): Promise<void>;
  requestPersistentStorage?(): Promise<"granted" | "denied" | "unsupported">;
  exportPdf(input: ExportPdfInput): Promise<ExportResult>;
  closeApp?(intent: CloseIntent): Promise<void>;
};
```

```ts
type CloseIntent = "wipe" | "keep";
```

`CloseIntent` is explicit rather than a boolean: `"wipe"` deletes the stored
copy before closing (finish), `"keep"` closes without touching storage.

```ts
type InitialRuntimeState = {
  questions: QuestionSet;
  storedDrafts: StoredDraftSummary[];
  appVersion: string;
};
```

`InitialRuntimeState` deliberately contains no file path and no export
directory: the browser lacks them and the desktop may not force them through the
shared contract. Runtime-specific start information stays inside the desktop
adapter and returns only via the export route.

`loadStoredDraft` loads one draft including its photo record. `saveStoredDraft`
writes draft and photo per the atomicity rules of §5.1/§5.2. `clearStoredDraft`
removes draft, photo and consent data of one id.

### 10.1 Export contracts ✅ (updated: save-dialog requirement)

✅ **Decided:** PDF export uses a save dialog defaulting to the OS Downloads
folder. The desktop path is implemented through the operating system's own save
dialog. Three export paths exist:

| Path                   | Runtime                                | Mechanism                                                                | Outcome known?                              |
| ---------------------- | -------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------- |
| Native save dialog     | Desktop                                | native dialog via bindings, defaults to OS Downloads                     | Yes — written / cancelled / failed          |
| Save picker            | browser, Chromium-only¹                | `showSaveFilePicker` + `startIn: "downloads"` as progressive enhancement | Yes — written / cancelled / failed          |
| Blob download fallback | browser baseline (Safari/Firefox etc.) | normal blob download, governed by browser settings                       | **No** — only "started" / "start-failed" ⚠️ |

```ts
type ExportPdfInput = {
  fileName: string;
  bytes: Uint8Array;
  pageCount: number;
};
```

`pageCount` takes over the role of the page count that the current
`SessionResult` in `src/types/session.ts` carries next to `path`; the page
warning in the preview needs it in both runtimes. The input contract
deliberately contains no path: the export destination is a runtime
responsibility.

```ts
type ExportResult = BrowserExportResult | DesktopExportResult;

type BrowserExportResult =
  | {
    kind: "browser-download";
    fileName: string;
    pageCount: number;
    outcome: "started" | "start-failed";
  }
  | {
    kind: "browser-save-picker";
    fileName: string;
    pageCount: number;
    outcome: "written" | "cancelled" | "write-failed";
  };
```

⚠️ The blob-download `outcome` deliberately has no value suggesting completion:

- `"started"` means only that the browser was offered a download. It is no proof
  the file definitively sits on disk, nor proof of the opposite.
- `"start-failed"` means only that the download **could not be started** (e.g. a
  refused download or a blob-URL creation error). It says nothing about
  downloads that did start.

On the save-picker path the outcome is honest because the app writes the bytes
itself: `"written"` (completed write), `"cancelled"` (user dismissed the picker
— neutral, not an error) or `"write-failed"`. Where the picker is absent, the
runtime falls back to the blob download and reports only that vocabulary.

The finish flow therefore always asks explicit user confirmation before
`finishSession()` may run — regardless of path, because even a `"written"`
outcome does not mean the user is done.

The capability `downloadOutcomeKnown` (§2) is three-state information: `true`
(runtime knows the outcome, e.g. filesystem write or save picker), `false`
(plain browser download) or absent when the runtime has no download channel. The
UI uses it only to pick honest text, never to let finishing proceed
automatically.

### 10.2 Desktop results

```ts
type DesktopExportResult = {
  kind: "filesystem";
  fileName: string;
  pageCount: number;
  path?: string;
  outcome: "written" | "cancelled" | "write-failed";
};
```

Only desktop may show a path, and only when writing genuinely succeeded
(`"written"`). `"cancelled"` means the user dismissed the native save dialog —
neutral, no error, nothing written.

## 11. Async and race contract

- Every session has an identity and every snapshot a `revision`.
- A save/render/import binds to the session identity **and** the draft revision
  current at that moment.
- Results from older sessions or revisions are ignored or safely finished
  without overwriting visible state.
- `clearSession` invalidates existing pending saves and renders.
- Two tabs may not both silently overwrite the same stored copy. ✅ Fixed: the
  single-writer strategy with one active draft per origin (D0-01). Write
  ownership is an exclusive Web Lock; `BroadcastChannel` carries takeover and
  release notifications. A takeover flushes pending work before the old writer
  releases the lock; the old tab becomes read-only/warned and may export what is
  visible before leaving.
- The controller is responsible for cancellation; components clean up their own
  DOM/listener/blob resources but are no second save coordinator.

## 12. Resource ownership

| Resource              | Owner                                        | Cleanup                                                 |
| --------------------- | -------------------------------------------- | ------------------------------------------------------- |
| Draft answers         | application controller                       | on finish/clear or session end                          |
| Photo bytes in memory | application controller/runtime photo service | on replace, clear or session unmount                    |
| Photo object URL      | owning component/resource manager            | `URL.revokeObjectURL` on replace/unmount/clear          |
| Preview bytes         | application controller                       | on new render or clear                                  |
| Preview object URL    | preview resource manager                     | on new render/unmount/clear                             |
| Imported PDF bytes    | import action/controller                     | not kept as a separate durable copy after decode        |
| Stored draft/photo    | runtime storage                              | only after explicit clear action or return to temporary |

## 13. Transport and binary data

- The browser production runtime calls local TypeScript functions directly;
  `Uint8Array` does not first pass through JSON/base64.
- Desktop bindings keep the existing bridge contract as long as native transport
  requires it.
- The HTTP `/api` mode is legacy development transport, not a fallback in a
  production browser build.
- Contract tests verify both runtimes deliver the same domain results, even
  where transport and export result differ.

## 14. UI view-model contracts

Each component receives a small props object with its own responsibility.
Examples of responsibilities, not mandatory final names:

- `StartScreenProps`: capabilities, list of draft summaries, actions for
  new/open/resume/delete.
- `WizardStepProps`: question-set step, answers, validation, step navigation and
  `setAnswer`.
- `PreviewScreenProps`: preview status, page count, export action, back action.
- `StorageControlsProps`: current mode, persistence status, capabilities and
  actions for remember/temporary/clear.
- `PhotoFieldProps`: current photo metadata, object-URL resource, validation
  error and choose/remove actions.

All loose props, snapshot, service and result types belong under `src/types/ui/`
or another fitting file under `src/types/`. TSX files contain no standalone
`type` or `interface` definitions.

## 15. Schema and version contracts

- The existing `ConceptFile.schemaVersion` remains the contract for PDF
  compatibility.
- Browser storage gets its own `storageSchemaVersion`, so local storage can
  change without needlessly bumping the PDF envelope.
- `QuestionSet.schemaVersion` and `version` keep their existing meaning.
- Every new persistent structure gets an explicit version and a documented
  read/migration policy at introduction.
- Old development data is not automatically deleted or claimed as new user
  consent.

## 16. Non-goals of these contracts

- No encrypted private vault or claim that browser profiles cannot see each
  other. ⚠️
- No automatic session sync between browser and desktop.
- No browser editor, central question source, accounts or organisation portal.
- No guarantee that browser storage stays permanent. ⚠️
- No guarantee that a plain browser download is definitively saved. ⚠️
- No change to PDF layout or template architecture because of Preact.

## 17. Open D0 decisions ❓

1. Final names and exact file splitting under `src/types/ui/`,
   `src/application/`, `src/runtime/browser/` and `src/runtime/desktop/`.
2. ✅ Single-writer implementation for multiple tabs: exclusive Web Lock plus
   `BroadcastChannel` takeover messages, with a visible conflict choice and a
   read-only/warned losing tab.
3. Whether an unknown question set in release 1 shows read-only information,
   allows safe editing of known `qid`s, or refuses import.
4. Final presentation of temporary/remembered status and Dutch copy for storage
   errors.
5. Final organisation of in-memory photos: bytes in the controller or a small
   runtime photo service with tokens.

✅ Decided and baked into the text above: one active draft per origin
(single-writer, D0-01); separate photo record per draft; dedicated custom domain
as target origin (deployment details deferred to the project owner); File System
Access API save picker as progressive enhancement with blob download as baseline
(§10.1); signing/notarisation deferred to the final release phase.

These decisions must be fixed in review before implementing phase 2/5; they are
no licence for agent-specific local solutions.
