# UI migration to Preact/TSX — design for phase 0

> ✅ **Status: the cutover has landed — the Preact wizard is the production
> truth on desktop.** The batches V1 (text, textarea, year), V2/V3 (choice
> fields plus date and period), V4 (repeatable groups), V5 (photo) and the
> screen batches S1 (start/import/resume), S2 (the wizard shell), S3 (preview),
> S4 (export/finish) and S5 (lifecycle flush and the native shutdown screen)
> first landed behind the probe route; the cutover increment made the probe
> composition the production wizard on `/`, removed the legacy wizard renderer
> (`src/ui/app/`, `src/ui/fields/`, `src/ui/index.html`) and retired the probe
> scaffolding (`CV_UI_PROBE`, the `/probe/` route, the menu item, the
> diagnostics panel). The desktop question editor has since migrated into the
> same Preact bundle on `/beheer` (§18). Remaining open work is browser release
> evidence and the manual native verification pass; the honest list lives in
> §17. Probe evidence and the component test harness:
> [preact-probe.md](preact-probe.md). As-built present:
> [architecture.md](architecture.md); target architecture:
> [pwa-architecture.md](pwa-architecture.md).

Legend: 🎯 goal · ✅ decided · ❓ open decision · ⚠️ caveat/honest limit · 🚧
not built yet · 🔒 privacy · 📦 distribution · 🧪 verification · 🧩 architecture

## 1. Decision and rationale ✅

Incremental migration of the shared CV wizard to **Preact + TypeScript/TSX +
Vite** — confirmed. 🎯 The goal is maintainability: small components, explicit
props, typed contracts, normal ES module imports, a controllable build.
Explicitly not a performance project and no reason to replace the visual design
or PDF layout.

Structural coupling in the current UI makes further development risky:

- classic scripts/IIFEs register each other via `globalThis`;
- `src/ui/app/core.js` holds session state, DOM dispatch, save coordination,
  validation, photo management and a very broad `ctx` object;
- `src/ui/fields/core.js` uses a global builder registry and card DOM with
  attached listeners;
- `src/ui.ts` concatenates scripts in an order implicitly depending on globals;
- the wizard cannot run in a static browser build without the current transport
  layer.

Preact/TSX does not fix that coupling by itself — so the design migrates
application boundaries first, then small testable UI batches, not "everything
into a framework at once".

## 2. Why not Fresh for this wizard ✅

1. The wizard is a local client application: the core flow needs no server
   rendering, database, session cookie or server routes.
2. GitHub Pages serves static files without a Deno server runtime.
3. The wizard needs no search-engine pre-rendering; that need belongs to the
   public site, which gets its own static build choice.
4. An islands/server framework would add a runtime concept while the real
   problem is the untyped, global client structure.

A future organisation portal chooses its framework only when real requirements
exist (portal deferred). The public site choice — static HTML, Markdown
generation or Astro-static — stays open per D0-41; see
[docs/public-site.md](public-site.md).

## 3. Why the PDF renderer stays ✅

`src/pdf.ts` and `src/pdf/` are already webview-independent; preview and export
share one renderer; `src/pdf/data.ts` owns the embedded draft and photo
attachments. This layer stabilises the migration. Invariants:

- no replacement of `pdf-lib` or the layout as a consequence of a framework
  choice; no second preview engine in Preact;
- no Preact, DOM, IndexedDB or filesystem import in `src/pdf/`;
- PDF bytes calculated locally in both runtimes;
- compatibility fixes get their own regression test, never ride in a UI batch.

The orchestration around the PDF does change: `src/exporter.ts` and
`src/cv-import.ts` mix pure logic with runtime I/O; that I/O moves behind
runtime adapters. Export uses a save dialog defaulting to the OS Downloads
folder — native dialog via bindings on desktop, `showSaveFilePicker` with
`startIn: "downloads"` as Chromium-only progressive enhancement in the browser,
blob download elsewhere (see [pwa-architecture.md](pwa-architecture.md) §6). The
current hardcoded export location is a defect to fix.

## 4. Current problem files

| File                                  | Problem                                                                                                                   | Migration meaning                                                                                       |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/ui/app/core.js`                  | `state`, `ctx`, save scheduling, screen dispatch, validation, photo object URLs — the de facto event/state/render system. | Split into framework-independent application modules; never one large Preact `App`.                     |
| `src/ui/app/boot.js`                  | Loads state, adopts/wipes drafts, registers `beforeunload`.                                                               | Becomes runtime composition, explicit capabilities per environment.                                     |
| `src/ui/app/start.js`                 | Start/resume/PDF import; calls `saveNow` immediately after import.                                                        | Import and storage intent contractually separated; key for autosave characterisation.                   |
| `src/ui/app/wizard.js`                | Step navigation, progress, cards, groups; re-renders the whole step.                                                      | Small screen components, stable field identity, controller props.                                       |
| `src/ui/app/preview.js`               | PDF bytes, blob URLs, export, wipe after `finishSession`.                                                                 | Critical for async race/download/resource contracts.                                                    |
| `src/ui/app/shutdown.js`              | Couples native shutdown to save/clear/close and fallbacks.                                                                | Native lifecycle moves to the desktop adapter.                                                          |
| `src/ui/app/done.js`                  | Shows a desktop-style saved path.                                                                                         | Must honestly distinguish browser download and desktop path.                                            |
| `src/ui/dom.js`                       | Own `h()`, icons, toast, dialogs; contains the WKWebView tabindex workaround.                                             | No second wrapper framework; tabindex/focus behaviour moves into typed primitives, structurally tested. |
| `src/ui/fields/core.js`               | `cardShell`, global `cvFieldBuilders`, dispatch on `question.type`, DOM-event refresh.                                    | Explicit field components and props; validation status from the contract layer.                         |
| `src/ui/fields/group.js`              | Repeatable groups mutate arrays, re-render everything, hunt focus via selectors.                                          | Highest complexity: keys, focus, add/remove without session duplication.                                |
| `src/ui/fields/photo.js`              | File input, save/delete APIs, blob preview, refocus, full render in one.                                                  | Small photo-intent component plus runtime port.                                                         |
| `src/ui/transport.js`                 | Chooses bindings or `POST /api` via globals.                                                                              | Becomes runtime injection; no `/api` in production.                                                     |
| `src/ui.ts`, `src/ui-constants.ts`    | Server assembly of `/fields.js`, `/app.js`, `/constants.js`.                                                              | Temporary; removed once editor and wizard drop served globals.                                          |
| `src/exporter.ts`, `src/cv-import.ts` | Pure PDF logic mixed with runtime I/O.                                                                                    | Split into pure parts plus adapters; renderer preserved.                                                |

## 5. Target interaction model 🧩

1. **Session snapshot** — immutable overview: questions, draft, active step,
   storage status, errors.
2. **Application actions** — named intents: `answerChanged`, `goToStep`,
   `importPdf`, `startDownload`, `requestShutdown`.
3. **Runtime capabilities** — what the environment can do: real file path,
   browser download, IndexedDB, bindings, menu/close events.
4. **Field props** — per field only question definition, value, validation
   status, focus/event callbacks, scoped ids.
5. **Local component state** — purely visual state (open/closed, caret
   intentions, temporary input).

The controller is the source of session truth. Hooks connect components to it
but never become a second storage layer. The broad `ctx` is not carried over as
a new "app context object".

## 6. Migration gates and sequence

```mermaid
flowchart LR
    D1["D1 characterise<br/>baseline + behaviour matrix"]
    D2["D2 extract application<br/>boundaries, legacy adapter"]
    D3["D3 one vertical slice<br/>Profile / basics.summary"]
    D4["D4 batches to<br/>functional parity"]
    D1 --> D2 --> D3 --> D4
```

| Gate   | Meaning                                                                                                             |
| ------ | ------------------------------------------------------------------------------------------------------------------- |
| **D1** | Baseline reproducible; important current behaviour characterised and protected.                                     |
| **D2** | Application boundaries extracted; legacy wizard uses smaller contracts without silently changing privacy behaviour. |
| **D3** | One Preact/TSX vertical slice genuinely works in browser and desktop: build, typecheck, PDF trial, lifecycle.       |
| **D4** | Full wizard at functional parity; old renderer phased out, desktop editor still works.                              |

Framework parity proves neither a public PWA nor changed storage consent.

## 7. D1 — characterise first, do not move yet 🧪

1. Behaviour matrix for all eleven field types: `text`, `textarea`, `radio`,
   `select`, `year`, `date`, `picklist`, `period`, `photo`, `rating`, `group`.
   Minimum per type: initial value, clearing, paste, masks, date notation,
   min/max year, repeatable groups, focus after add/remove, validation
   indicator, storage moment.
2. Characterise screen behaviour: boot, start/resume, PDF import, step
   navigation, preview, failed render, export, finish, shutdown, editor
   navigation.
3. Autosave ordering with synthetic fixtures: debounce, save on step change,
   `saving`/`pendingSave`, late errors, `beforeunload`, double imports.
4. PDF semantics with/without photo, long content, corrupt files. Bit-identical
   comparison is unsuitable (timestamps); compare structure, attachments, text,
   demonstrable layout features.
5. Classify existing tests as behaviour, contract or implementation-bound.
   Implementation-bound tests are replaced first, never silently deleted.
6. Isolated browser harness or small trial — no broadened `deno task verify`
   rights, no real user data.

**D1 exit:** main flows have fixtures and a reproducible baseline; known
existing defects noted separately, not adopted as desired behaviour; explicit
list of legacy parts the editor still needs; no framework added and no product
code migrated on D1 alone.

## 8. D2 — extract application boundaries, legacy as temporary shell

Concepts to extract:

1. **Answer/field validation** from `core.js` — `isFilled`, group content,
   period, picklist, year — as pure named modules with tests.
2. **Draft operations**: create, set/remove answer, `updatedAt`, last step.
3. **Session controller**: snapshot, actions, current step, screen intent.
4. **Save coordinator**: debounce, pending saves, session generation,
   cancellation, error status, late writes. The 400 ms semantics stay
   recognisable; consent behaviour unchanged in this phase.
5. **Resource coordinator**: photo/preview blob URLs, revoke on
   replace/unmount/wipe.
6. **PDF use cases**: render, import, export bytes — destination lives in the
   runtime adapter.
7. **Runtime contracts**: desktop may have a path and close/menu capability;
   browser may not. `LoadedState`/`SessionResult` in `src/types/session.ts`
   adjusted or split accordingly (D0-17).

**Temporary legacy adapter** — feeds the new controller into the old render
system. Temporary with a named owner; no second persistent store; no new global
APIs; removable at D4 without breaking the editor.

**D2 exit:** legacy wizard works via the extracted boundaries; PDF regressions
and baselines green; no new broad `ctx`; browser-like use cases run in-memory
without a Deno store; storage consent unchanged as a side effect.

## 9. D3 — one vertical Preact/TSX/Vite slice

Proposed slice: the **Profile** step — one textarea (`basics.summary`), small
enough to test shell, controller, field component, caret, focus, validation,
async errors and cleanup. A small `TextField` trial can prove the primitive
first; exact slice fixed at D0 (D0-18).

Build-up:

1. Add pinned Preact/Vite tooling after compatibility check; one Preact runtime,
   no unnecessary React-compat layer.
2. Real TSX typecheck, fmt/lint and source conventions; scanner covers `.tsx`
   and build files before components grow (D0-19).
3. Separate browser/desktop entrypoints loading the same small shell with
   different runtime adapters.
4. Import helpers, constants, types as ES modules; no new `globalThis.cv*`.
5. Controller binding without full-screen replacement per keystroke; caret
   retention tested explicitly.
6. Test async errors, unmount during render/save, cleanup of timers and object
   URLs.
7. Prove `pdf-lib` in the browser bundle: dummy draft, dummy photo, decode
   roundtrip — feasibility of local bytes only, not yet a PWA.
8. Test in the real desktop webview and a real browser; DOM simulation alone is
   insufficient.
9. Verify desktop packaging includes the Vite assets — the `--include src/ui`
   assumption must not silently survive.

**DOM ownership during the slice.** Legacy and Preact may coexist but never as
two owners of the same DOM subtree. Allowed: separate entrypoints, separate
routes, one exclusive root per runtime variant. Not allowed: Preact mounted
inside a legacy `h()`-managed subtree that legacy keeps replacing. Per slice,
one owner holds root `#app`.

**D3 exit:** slice genuinely runs in WKWebView/desktop and a supported browser;
TSX under format/lint/typecheck/conventions scan; browser variant makes PDF
bytes locally without `/api`; desktop build starts without a Vite dev server;
bundle size, ergonomics and testability assessed — a working screenshot alone is
not D3 evidence (criteria per D0-25).

## 10. D4 — incremental migration in small batches

### 10.1 UI primitives first

Typed primitives replacing `h()` — not a second generic DOM wrapper: buttons and
icon buttons, cards and card headers, notices and loading/error messages,
dialogs with focus containment and restoration, screen title and focus
navigation, safe SVG icons from existing icon data.

### 10.2 Field batches

| Batch                | Sources                                             | Key parity                                                                                                                                                                              |
| -------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| V1 text and textarea | `text.js`                                           | labels, placeholders, inputMode, rows, clearing, caret, validation indicator — **landed behind the probe route, including `year.js`; parity tests in `tests/ui-preact-fields_test.ts`** |
| V2 choice fields     | `radio.js`, `select.js`, `picklist.js`, `rating.js` | name/id stability, checking behaviour, custom options, keyboard and screen-reader labels — **landed behind the probe route; parity tests in `tests/ui-preact-choice-fields_test.ts`**   |
| V3 date-oriented     | `date.js`, `period.js` (`year.js` landed with V1)   | masks, "present", min/max, date input values, validation — **date and period landed behind the probe route; parity tests in `tests/ui-preact-period-fields_test.ts`**                   |
| V4 repeatable groups | `group.js`                                          | keys/identity, nested scopes, add/remove, max, focus, nested validation — **landed behind the probe route; parity tests in `tests/ui-preact-group-fields_test.ts`**                     |
| V5 photo             | `photo.js`                                          | file input, accept limits, preview, replace/remove, resource cleanup, runtime errors — **landed behind the probe route; parity tests in `tests/ui-preact-photo-field_test.ts`**         |

Each batch is independently testable and starts only when previous dependencies
are stable. Fields never call stores directly; they report intents to the
controller or a small photo use case.

**Batch V1 defect fix — year validation.** The characterisation
(`tests/char-ui-fields-text_test.ts`) pins legacy behaviour where the year field
shows a validation error visually but still saves the incomplete or out-of-range
value into the draft. Saving invalid data is a defect, not a quirk: the
validation layer (`isYearAnswerComplete`) already treats such values as
unfilled, so the stored answer contradicted the validation model. The migrated
`YearField` keeps the incomplete input as local temporary input state
(interaction model §5.5) and reports only valid-or-empty values to the
controller; the legacy field is unchanged as long as it remains production
truth. All other pinned behaviour — digit stripping, the four-character cap,
error element semantics, `aria-invalid`/`aria-describedby` wiring, raw string
reporting for text fields — is preserved as parity behaviour.

**Batch V2/V3 notes — choice fields, date and period.**

_Typed primitives._ `src/ui-preact/primitives/` carries the first typed
primitives replacing the `h()` tabindex workaround: `RadioInput` and
`CheckboxInput` render `tabindex="0"` structurally (WKWebView fact, §11), and
`TextButton` does the same for buttons. Text, date, select and textarea inputs
keep their native tab behaviour without an explicit tabindex, exactly as before.

_Sync semantics for externally changed answers._ Fields with local temporary
input state (year, period) use `useLocalMirror` from
`src/ui-preact/use-local-mirror.ts`. The mirror keeps the local draft plus the
last value the field itself reported, in incoming units. On every render the
incoming prop is compared with that last report: equal means the controller
round-trip explains the prop, so the local draft wins; different means the
answer changed externally (a future PDF import, draft adoption) and the local
draft resets to the incoming value. This preserves incomplete local input across
the controller round-trip (an incomplete year reports `""` yet stays visible)
without a keyed remount, so caret and focus survive normal typing. The same
mirror is retrofitted onto the V1 year field; the test harness now feeds
reported answers back into the component, simulating the controller.

_Defect decisions._

1. **Radio and rating deselection — fixed.** Legacy pins show a chosen radio can
   never be unselected, so an accidental answer (for example a wrong rijbewijs
   answer) is stuck in the draft and in the PDF. Nothing in the validation or
   draft model requires a radio answer to persist — clearing simply removes the
   answer — so the migrated `RadioInput` deselects when the user clicks the
   already-selected option, reporting `null`. Rating shares the primitive and
   follows the same rule.
2. **Picklist empty reports `null` — preserved, and moot.** The legacy field
   reports `null` rather than `[]` when the last option is unchecked. The
   migrated field keeps that contract, although the distinction is invisible in
   the new controller because `setAnswer` removes empty values either way.
3. **Period without `van` — fixed.** Legacy stores `{van: "", tot: "heden"}` (or
   a bare `tot`) when the user checks heden or types an end date without a start
   date. That contradicts the validation model (`isPeriodAnswerFilled` requires
   `van`), the same defect class as the V1 year fix. The migrated `PeriodField`
   reports `null` whenever `van` is empty; the typed or checked input stays
   visible as local mirror state and joins the report as soon as `van` is
   filled.
4. **Typed `tot` survives under the disabled input — preserved as parity
   quirk.** While heden is checked the disabled `tot` input keeps showing the
   previously typed date, greyed out, and unchecking heden revives it in the
   report. The stored answer is correct throughout (`tot: "heden"`), disabled
   inputs conventionally keep their value, and clearing it would lose user
   input. Documented, not a defect.
5. **`van`-only counts as filled — preserved.** This is the validation model
   itself (`isPeriodAnswerFilled`), not a UI accident.

_Minor accepted deviation._ Legacy `h()` wrote checkbox `value` as an attribute;
Preact controls it as a property. Nothing reads the attribute — selection logic
uses question data, not the DOM — so the parity tests assert the property
instead.

**Batch V4 notes — repeatable groups.**

_Mirror as re-render protection._ Legacy typing never re-renders the group, so
rows the user added stay visible even when the report becomes `null` (clearing
the last filled child). The migrated group re-renders on every keystroke through
the controller round-trip, so a naive implementation would collapse the rows
mid-edit the moment the answer disappears from the draft. `GroupField` therefore
keeps the entry list in a `useLocalMirror`: the report (`null` or the entry
array) is the synchronisation unit, and rows survive exactly as long as legacy
kept them. An externally changed answer (future PDF import, draft adoption)
still resets the rows, proven by the mirror semantics shared with the year and
period fields.

_Entry identity._ Entries key by index. The immutable copies preserve position,
so keys are stable across keystrokes and caret/focus survive; removing an entry
shifts the keys of later entries, and the mirror's external-change semantics
resync their contents. Focus never depends on keys: it is managed explicitly
(see below).

_Focus management._ The picklist `pendingFocus` + effect pattern extends to two
group intents (`GROUP_FOCUS` in `src/constants/fields.ts`). After add, focus
lands on the first `input, select, textarea` of the new last instance (button,
then screen title as legacy fallbacks). After remove, focus lands on the add
button, then the last remove button, then the screen title — exactly the legacy
chain. `src/ui-preact/fields/group-focus.ts` resolves targets over the direct
children of the group root ref, so nested groups can never confuse the query;
the deno-dom `:scope` selector is not needed.

_Defect decisions._

1. **Answer arrays mutated in place — fixed.** Legacy writes child values into
   the existing array and entry objects. The migrated group copies the array and
   the touched entry on every write (`withChildValue` in
   `src/ui-preact/fields/group-shape.ts`); the controller additionally freezes
   every snapshot, so mutation is not even possible. The parity test asserts the
   original array is untouched and the report is a fresh object.
2. **Empty entries in the middle are kept — preserved.** This is correct
   behaviour, not a defect: rows are user-created structure, the validation
   model (`hasGroupAnswerContent`) only requires that _some_ entry has content,
   and dropping empty rows on report would destroy input context. The report
   keeps the full array whenever any entry has content.
3. **Clearing the last filled child reports `null` — consistent.** The
   controller's `setAnswer` removes empty values either way, so `null` and the
   removal semantics line up exactly. The visible rows survive through the
   mirror (see above), which is the behaviour legacy got for free by not
   re-rendering.
4. **Double `scheduleSave` per nested keystroke — non-issue in the new
   architecture.** Legacy fired the debounce once from the child field and once
   from the group write. Migrated fields carry no save scheduling at all: they
   report answer intents to the controller and nothing else. At the V4 landing
   saves were not wired yet, so there was nothing to double-fire. Since batch S2
   the save coordinator subscribes to controller revisions, and the integration
   test still pins exactly one revision — therefore one debounced save intent —
   per nested keystroke.

_Report-shape parity._ The three legacy report shapes are preserved exactly:
typing reports the full array when any entry has content and `null` otherwise;
removing reports the spliced array while it still has entries and `null` when
none remain; adding reports the raw extended array — which means the draft can
hold `[{}]` after the first add, exactly as legacy stored it. The group card
keeps `role="group"` with `aria-labelledby` on the card title; child cards keep
their scoped `data-qid` and input ids (`veld-work-0-position`).

_Layout correction after cutover._ A group card is a composite container rather
than a simple input and therefore spans the full card-grid width. That gives
each nested instance enough measure for its own two-column grid on wide screens;
on narrow screens the instance collapses to one column. The narrow shell track
uses `minmax(0, 1fr)`, keeping the horizontally scrollable step rail inside the
viewport instead of letting its content width force page-level horizontal
scrolling.

_Wizard slice extension._ The probe slice now renders the real Werkervaring step
— the first step with a group question in `defaultQuestions()` — under the
harness-critical Contact step. The webview harness contract is unchanged: the
name input stays the first `input[type="text"]` in DOM order, pinned by a slice
test, and revision increments remain one per keystroke.

_Harness note._ The deno-dom harness style patch learned `setProperty` because
Preact sets CSS custom properties (`--group-columns`) through that API; plain
property assignment covers all other style writes.

**Batch S2 notes — wizard shell, validation and autosave wiring.**

_Shell parity._ The probe slice is no longer two fixed steps rendered together.
`WizardShell` renders one controller-selected step inside the legacy shell
shape: step rail (`nav[aria-label="Stappen"]`, `.rail-step`, `aria-current`),
the rounded percentage progressbar with Dutch `Stap x van y` text, screen title
focus, previous/next buttons and `scrollTo({top: 0})` after an accepted step
change. All seven steps of `defaultQuestions()` are navigable through the rail
and previous/next controls. The final empty **Afronden** step deliberately shows
an honest migration notice instead of the legacy automatic preview: preview is
batch S3, so the automatic iframe behaviour is explicitly not claimed as parity
yet.

_Defect fix — `lastStepId`._ Legacy saved the step being left because `goToStep`
called `saveNow()` before changing `state.stepIndex`. The extracted session
controller already writes the target step id atomically in `goToStep`; the
migrated shell now relies on that contract. Navigation and save payloads
therefore carry the step navigated **to** (`profiel` after leaving Contact),
pinned in `tests/ui-preact-wizard_test.ts` and
`tests/seam-save-coordinator_test.ts`. The legacy wizard is unchanged while it
remains production truth.

_Defect fix — navigation validation._ This document did not prescribe blocking
or warning semantics, so the batch fallback applies: forward navigation remains
**allowed**. Attempting forward navigation while a top-level required question
on the current step is incomplete according to `isAnswerFilled` marks that step
as validated. The navigation itself still happens; when the user returns to the
marked step, a Dutch alert explains that not all required fields are filled and
each missing required card gets `card--error` plus a visible field error.
Filling the answer clears the marking without a remount, while emptying it again
on an already validated step makes the marking visible again. Backward
navigation never activates validation. Requiredness inside repeatable group
entries is deliberately out of scope for this first semantics because the
validation model only defines group content as a whole. Legacy never validates
or marks progression; that behaviour is a defect and is not carried over.

_Save coordinator seam._ `src/application/save-coordinator.ts` is
runtime-neutral and subscribes to controller revisions. It keeps the legacy
semantics that still apply: 400 ms debounce, repeated revisions coalesce into
one settled write, no write for a concept without answers, `saveNow()` bypasses
the debounce, one follow-up write is queued when a save is already in flight,
and several queued requests collapse into one follow-up. An accepted step change
invokes `saveNow()` after the controller has atomically moved to the target
step: save-on-step-change therefore remains immediate while the payload carries
the corrected target `lastStepId`. Ordinary answer revisions remain debounced.
Persistence goes through the injected `ConceptSavePort`; errors and successful
writes are reported through injected callbacks. The probe composition plugs in
`src/runtime/desktop/bindings-save-port.ts`, a narrow adapter over the existing
`saveConcept` binding, so the desktop/probe path really persists without the
application layer knowing bindings. A future browser adapter can implement the
same port without changing the coordinator or components. Error presentation in
the probe is deliberately minimal and generic (`Opslaan mislukt.`) and clears
after a later successful write; the full persistence status model remains part
of the storage/privacy batches.

_Parity proof._ `tests/ui-preact-wizard_test.ts` pins the rail, progress ARIA
contract, focus, navigation disabled states, immediate `saveNow()` wiring on an
accepted step change, rail jumps, final-step notice, scroll behaviour and the
validation activation, persistence and clearing semantics.
`tests/seam-save-coordinator_test.ts` mirrors the revision-driven autosave
characterisations that apply to this batch with an injected fake scheduler and
save port, plus cancellation/disposal and the new target-step payload.
`beforeunload` remains lifecycle wiring for the shutdown batch; the coordinator
already exposes the immediate `saveNow()` primitive for it.
`tests/seam-bindings-save-port_test.ts` pins the desktop binding seam and the
absent-port browser-shaped case. The packaged WKWebView harness contract is
unchanged: `basics.name` is still the first text input in DOM order and each
keystroke still raises exactly one controller revision.

**Batch V5 notes — photo.**

_Runtime port._ The migrated `PhotoField` never calls bindings directly: it
works against a minimal `PhotoPort` (`save`/`remove`/`read` for the active
draft) from `src/types/application.ts`, with `createBindingsPhotoPort` as the
desktop adapter over the existing `savePhoto`/`deletePhoto`/`loadPhoto`
bindings. Object URLs are created through an injected `ObjectUrls` factory
(`browserObjectUrls` in production, a mock in tests), so the blob resource
lifecycle is pinned structurally: the preview object URL is revoked when the
photo is replaced, when the answer is removed and when the field unmounts.

_Validation._ Mime and size validation now happens in the field before saving,
reusing `PHOTO_MIME_TYPES`/`MAX_PHOTO_BYTES` and the same Dutch messages the
store throws (`src/constants/media.ts`, now shared with `src/store/photos.ts`).
The pure checks live in `src/application/photo-validation.ts`.

_Defect fixes._

1. **Swallowed `deletePhoto` failures — fixed.** Legacy caught and dropped
   delete failures both when replacing and when removing a photo. The migrated
   remove flow deletes first and only clears the answer after a successful
   delete; a failure keeps the answer and shows `Foto verwijderen mislukt.`
   inline (`role="alert"`), so the UI never claims a removal that did not
   happen. A failing delete of the previous file after a successful replace is
   likewise surfaced instead of swallowed.
2. **Missing photo file — surfaced in the field, preserved in the render path.**
   Legacy silently rendered the placeholder icon when the stored photo file
   could not be read. The migrated field shows the honest inline error
   `De opgeslagen foto kon niet worden geladen.` The PDF render path
   (`readPhotoFor` returning `undefined`) still silently renders without a
   photo: changing that requires render-pipeline changes outside this batch and
   is recorded here as a preserved defect for the export batch (S4).

_Parity kept._ Wrapper shape (`div.photo`, `role="group"`, `aria-labelledby` on
the card title), the hidden file input (`visually-hidden`, `tabindex="-1"`,
`aria-hidden="true"`, question `accept` override), the filled choose button with
trailing `-kiezen` id, the remove button only when a photo exists, the
save-before-delete ordering on replace, and the save-failure message
`Foto opslaan mislukt: <reden>` — now inline instead of a toast, because toasts
are not migrated. Save scheduling is not carried into the field: clearing or
setting the answer drives one controller revision, which the save coordinator
picks up.

**Batch S3 notes — preview.**

_Same render route._ `PreviewScreen` renders through a minimal `PdfRenderPort`
(`render(concept)`), with `createBindingsRenderPort` as the desktop adapter over
the existing `renderPdf` binding — the exact server-side render path export
uses, including photo resolution. There is no simplified preview engine. A
browser-local adapter can implement the same port over the pure
`renderConceptPdf` later; the integration test already proves that shape by
rendering a real draft through `renderConceptPdf` and decoding the bytes with
`loadCvPdf`.

_Resource ownership._ The preview object URL is created only after a successful
render and is owned by the effect that created it: it is revoked on re-render (a
changed concept re-runs the effect), on unmount and — by never being created —
when the render finishes after unmount. The state machine is
`rendering`/`ready`/`failed` per the contract vocabulary; a render result that
arrives after cancellation is dropped without creating a URL.

_Parity kept._ The loading line (`PDF wordt gemaakt…`, `role="status"`), the
error card (`card--error`, `role="alert"`, `PDF maken mislukt: <reden>`, Terug
button), the single-page and multi-page notices with their exact Dutch copy and
`notice`/`notice--ok` classes, the `iframe.preview-frame` titled
`Voorbeeld van je cv`, and the `Inhoud aanpassen` back action. Export and finish
buttons are deliberately absent: they are batch S4.

_Wizard integration._ The final empty **Afronden** step renders the preview as
its step content inside the existing wizard shell — the honest migration notice
is gone. Navigation to the preview and back runs entirely through the
controller's `stepIndex` (rail, previous/next and the preview's own back
button); leaving the step unmounts the preview and revokes its object URL, so
every entry renders fresh. Where the runtime offers no render port (browser
composition today), the step honestly shows
`De preview is in deze omgeving nog niet beschikbaar.` — the same pattern the
photo field uses for absent photo services.

### 10.4 Screen batch notes — S1, S4 and S5

**Batch S1 notes — start, import and resume.**

_Runtime port._ The migrated start screen never calls bindings directly:
`StartPort` (`loadConcept`/`clearConcept`) from `src/types/ui/start.ts` is
implemented by `createBindingsStartPort` over the existing `loadState` and
`clearConcept` bindings. Boot adopts the legacy semantics: a stored draft with
answers produces the resume card; a stored draft without answers is cleared and
the start screen shows only the open card; a boot failure renders the error card
with the exact legacy retry shape (`Er ging iets mis` / `Opnieuw
proberen`).

_PDF import._ Import runs through the pure `decodeCvPdf` use case wrapped by
`src/application/pdf-import.ts` (`importPdfDraft`): decode is runtime-neutral
and photo persistence goes through the injected `PhotoPort`, exactly the split
the contracts prescribe. Only after a successful decode plus photo persist does
the controller adopt the concept (`adoptConcept` — new controller method next to
`clearConcept`), and one immediate `saveNow()` follows, mirroring the legacy
import-then-save ordering. The error strings are the exact legacy Dutch
sentences: the too-large precheck (`Dit pdf-bestand is te groot.`, never
prefixed), the import failure prefix `Cv openen mislukt:` wrapping the decoder
messages (`Dit bestand is geen geldige pdf.`,
`Deze pdf bevat geen
cv-gegevens van CV-Maker.`,
`Deze pdf is niet door CV-Maker gemaakt.`,
`Deze
cv-pdf is gemaakt met een andere versie van CV-Maker.`), and
`Wissen mislukt:` for a failed wipe. They render inline (`role="alert"`) because
toasts are not migrated. The file picker wiring is structural only: a hidden
`input[type=file][accept="application/pdf"]` with `tabindex="-1"` and
`aria-hidden="true"`, exactly the legacy shape; real file picking is verified
manually.

_Resume summary deviation._ Legacy showed the draft's name on the start screen
(`… voor <naam>.`). The migrated summary deliberately shows only the save time
(`Laatst opgeslagen op <tijd>.`), following the D0-P5 proposal in
[privacy-and-storage.md](privacy-and-storage.md): names are privacy-sensitive on
shared devices. Recorded here as a deliberate improvement pending the formal
D0-P5 decision.

**Batch S4 notes — export and finish.**

_Two separate user actions._ Per the privacy doc §4.3 and the contracts §7.1,
export and finish are no longer one binding-shaped operation:

1. **Export** (`Opslaan als PDF`) goes through the injected `PdfExportPort`
   (`src/types/ui/export.ts`); `createBindingsExportPort` is the desktop adapter
   over the existing `exportSession` binding, so desktop behaviour is unchanged
   for now. ⚠️ The save-dialog/Downloads destination change decided in the
   contracts (§10.1) is deliberately **not** part of this batch: it is a
   separate increment per [distribution.md](distribution.md) and applies to both
   wizards at once. Desktop export success shows the path inline
   (`Opgeslagen:
   <pad>`, `role="status"`); a browser blob download only says
   `Download
   gestart: <bestandsnaam>` because the browser cannot prove
   completion. Failure shows `Opslaan mislukt:
   <reden>` inline — export
   **never** clears anything, proven in `tests/ui-preact-export-finish_test.ts`.
2. **Finish** (`Afronden en gegevens wissen`) opens an explicit confirmation
   dialog mirroring the legacy shape (`role="dialog"`, `aria-modal`, titled
   `Gegevens wissen?`, `Ja, afronden`/`Annuleren`). The message is honestly
   rewritten for the split semantics: finishing itself saves no PDF. Only after
   confirmation does finish wipe draft **and** photo through the port (the
   `clearConcept` binding already deletes the stored photo file), then the
   in-memory concept is cleared (`controller.clearConcept()`) and the done
   screen appears. Cancelling wipes nothing; a failing wipe shows
   `Afronden
   mislukt: <reden>` and never claims completion. The legacy
   `finishSession` binding (export+clear in one) is deliberately **not** used by
   the migrated flow.

_Defect decision — missing photo file._ The preserved V5 defect (a stored photo
file that cannot be read silently disappears from the rendered PDF) is now
surfaced: when the concept references a photo and reading it through the
`PhotoPort` fails or returns nothing, the preview shows the honest notice
`De
opgeslagen foto kon niet worden geladen. De pdf bevat geen foto.` Because
preview and export share one render route, this notice covers the export flow as
well. The render pipeline itself still renders without the photo — changing that
stays out of scope — but the user is no longer silently misinformed. Tests pin
both directions in `tests/ui-preact-export-finish_test.ts`.

_Honest limitations._ The confirmation dialog now implements focus containment,
background inertness and focus restoration in `ConfirmDialog`; only real
keyboard movement in native webviews remains manual evidence. The done screen no
longer shows a saved path — finishing exports nothing, so there is no path to
show; the copy honestly points at earlier exports instead.

**Batch S5 notes — lifecycle flush.**

`registerLifecycleFlush` (`src/ui-preact/lifecycle-flush.ts`) composes the
already-available `saveNow()` onto `beforeunload` and returns an unregister.
Semantics are honest best-effort, per the privacy doc §4.6: persistence happens
during interaction (debounce plus save-on-step-change); the unload flush only
exists because desktop unload usually fires. Mobile/backgrounded browsers never
guarantee `beforeunload` execution and the app never relies on it. The
composition flushes pending saves — `saveNow()` cancels the open debounce timer
and writes immediately, so a pending change is not lost when the unload does
fire. Tests pin the flush, the non-flushed debounce baseline, unregistering and
the empty-draft case with a fake scheduler in
`tests/ui-preact-lifecycle_test.ts`.

**Batch S5 completion — native shutdown screen.**

The native close-intent screen has landed behind the probe route, completing S5.
The pieces mirror the extracted-boundary pattern of the earlier batches:

- `ShutdownScreen` (`src/ui-preact/shutdown-screen.tsx`) reproduces the legacy
  structure exactly: the narrow page with eyebrow, screen title (focused on
  mount, `preventScroll`, parity with `focusTitle`), subtitle, the
  `Gegevens wissen?` card with its answers-dependent help text, and the stacked
  actions — filled `Gegevens wissen en sluiten`, `Bewaren en sluiten` and
  `Terug naar de wizard`. The copy lives in `src/constants/shutdown.ts`.
- `closeApplication` (`src/application/shutdown-close.ts`) is the
  runtime-neutral close flow with the exact legacy ordering: `saveNow()` first,
  then — only for the wipe choice — clearing through the injected port, then
  `close(clear)`. Any failure in that chain falls back to the injected native
  confirm question (`Gegevens wissen en afsluiten?`), which retries the close
  with the confirmed choice and swallows a repeated failure, exactly like
  legacy. The result never claims completion when closing failed; the probe
  composition surfaces a remaining failure inline (`role="alert"`) because
  toasts are not migrated.
- `createBindingsShutdownPort` (`src/runtime/desktop/bindings-shutdown-port.ts`)
  adapts the existing `closeApp` window binding, so `main.ts` needs no change:
  the same binding contract, the same close guard, the same native fallback when
  `executeJs` itself fails.
- The composition registers `window.cvShutdown` (constant `CV_SHUTDOWN_GLOBAL`)
  only when the desktop close port exists, so the native close guard in
  `main.ts` reaches the probe exactly as it reaches the legacy wizard. Without
  the port (pure browser) no global is registered and no close interception
  exists — the platform never requires one there.

_Deliberate deviation._ Legacy `Terug naar de wizard` unconditionally switches
to the wizard screen, which was safe because legacy always holds a concept. The
probe boots through the start screen, so the migrated back action returns to the
screen that was active at the close intent instead. The shutdown screen itself
is unreachable in the legacy-only flows and the deviation is confined to the
probe composition.

Tests in `tests/ui-preact-shutdown_test.ts` pin the wipe/keep ordering through
the ports, the fallback matrix (confirmed wipe, declined wipe, failing save,
failing fallback close), the screen structure and copy, focus on the title, the
WKWebView tabindex of all three buttons, the bindings seam and — structurally —
the native wiring in `main.ts` (close guard, `cvShutdown` executeJs, the native
fallback question). Real native close behaviour in the running desktop app
remains manual-verification debt, as with all native keyboard/window behaviour.

### 10.3 Screen batches

| Batch                        | Sources                                   | Scope                                                                                                                                                                                               |
| ---------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1 start and resume          | `boot.js`, `start.js`, parts of `core.js` | boot error, new CV, open PDF, resume/wipe draft — **landed behind the probe route; tests in `tests/ui-preact-start_test.ts` and `tests/application-pdf-import_test.ts`**                            |
| S2 wizard core               | `wizard.js`, field contracts              | step rail, progress, cards, previous/next, focus and scroll — **landed behind the probe route; shell/autosave tests in `tests/ui-preact-wizard_test.ts` and `tests/seam-save-coordinator_test.ts`** |
| S3 preview                   | `preview.js`                              | async render, page warning, error path, blob cleanup — **landed behind the probe route; tests in `tests/ui-preact-preview_test.ts`**                                                                |
| S4 export and finish         | `preview.js`, `done.js`                   | download/export path separated, confirmation, errors without false success — **landed behind the probe route; tests in `tests/ui-preact-export-finish_test.ts`**                                    |
| S5 shutdown/native lifecycle | `shutdown.js`, parts of `main.ts`         | **landed behind the probe route** — `beforeunload` flush (tests in `tests/ui-preact-lifecycle_test.ts`) plus the native close-intent/keep-wipe screen (tests in `tests/ui-preact-shutdown_test.ts`) |

Preview and shutdown migrate only after stable resource and session contracts.

## 11. WKWebView tabindex and accessibility ⚠️

`src/ui/dom.js` sets `tabindex="0"` on elements WebKit otherwise skips without
macOS keyboard navigation: buttons, links with `href`, checkbox/radio inputs,
`summary`. This is a platform fact and must not disappear because JSX has no
default need for it.

1. Button/radio/checkbox/link/disclosure primitives get explicit tabIndex
   agreements matching the current structural tab order, unless a deliberate
   documented improvement is chosen.
2. Tab order is tested structurally (DOM + tabindex attributes); a simulated
   `KeyboardEvent` never proves real native focus movement.
3. Manual real keystrokes in the running desktop app remain required for
   WKWebView and WebView2.
4. Focus behaviour preserved: screen title focused after screen change, dialogs
   contain and restore focus, groups focus predictably after add/remove.
5. Real labels and descriptive aria relations; dataset/id conventions from
   `fields/core.js` unchanged without reason when tests or accessibility depend
   on them.

## 12. Editor isolation during the wizard cutover — superseded ✅

During the wizard cutover the desktop question editor temporarily stayed legacy
in an isolated entrypoint. That isolation had clear conditions: navigation had
to keep working, question-file compatibility and `qid` behaviour had to stay
tested, editor-only helpers were explicitly classified, and the temporary state
was not allowed to become invisible permanence.

Those conditions have now been discharged by the editor migration in §18. This
section remains as the historical design constraint that made the safe staged
migration possible; it no longer describes current production code.

## 13. Removal and rollback

**Removal** of old renderer parts only when: parity in behaviour and components;
the implementation-bound test replaced by an equivalent behaviour/
contract/component test; no hidden editor dependency; separately reviewed —
framework parity alone is no removal permission.

| Moment                | Rollback decision                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------ |
| Before D3             | Tooling, TSX scan or asset inclusion unreliable → no batch proceeds; legacy wizard remains production truth. |
| During D3             | A failed slice is not extended; removed or moved behind a non-default entrypoint. No parallel slices.        |
| During a field batch  | Caret/validation/focus regression → old batch stays active; new components only in a test entrypoint.        |
| During a screen batch | Data-loss/autosave/preview regression → that batch reverts to legacy without undoing successful extraction.  |
| After D4              | A privacy/PWA fault is no reason to revive the old wizard; fix it in controller, adapter or service worker.  |

The D2 extractions are improvements, not experiments: rollback means keeping the
old render system on the new contracts, not re-merging contracts with DOM code.
Fallback without permanent feature flags (D0-27).

## 14. Language and i18n direction ✅

Code and documentation in English (UK) going forward. The UI stays Dutch for
now; i18n is a later planned phase. New UI strings must be structured — keyed,
centralised, no concatenation in components — so extraction for i18n does not
require a rewrite.

## 15. Open D0 decision points ❓

The register in [docs/pwa-execution.md](pwa-execution.md) is the central status
list; this document owns the substance of the points listed here.

| Item  | Substance                                                                                 |
| ----- | ----------------------------------------------------------------------------------------- |
| D0-18 | Exact first slice — proposed Profile/`basics.summary` with a small `TextField` trial.     |
| D0-19 | Scanner coverage of `.tsx` without weakening existing checks.                             |
| D0-20 | Legacy entrypoint form — proposal: separate entrypoint, exclusive DOM root.               |
| D0-21 | `beforeunload`/bfcache/mobile lifecycle — write during interaction, never rely on unload. |
| D0-22 | Editor-dependent helpers kept temporarily; phase-out owner.                               |
| D0-23 | Editor legacy in isolated entrypoint, or migrate earlier.                                 |
| D0-24 | Which implementation-bound tests are replaced first.                                      |
| D0-25 | Objective D3 criteria: bundle, ergonomics, assets, pdf-lib behaviour.                     |
| D0-26 | UI text the browser release shows about the question editor.                              |
| D0-27 | Rollback switching without permanent feature flags.                                       |

## 16. Compact definition of done for D4 ✅

- all wizard fields and screens work functionally in Preact on desktop **and**
  in the browser trial;
- no parallel permanent legacy wizard is maintained;
- the desktop editor still works, remaining legacy dependencies documented;
- autosave, late async results, blob resources and focus behaviour tested
  race-proof;
- browser trial uses no `/api`; desktop app needs no Vite dev server;
- functional parity assessed, but no public PWA-release claim or new privacy
  promise attached yet.

## 17. Cutover — landed ✅

The cutover increment made the Preact composition the production wizard. This
section records the mechanics, the removals and their justification, and the
honest remaining gaps.

### 17.1 Cutover mechanics

1. **Production route.** `/` serves the built `index.html` of the Vite bundle
   (`dist/web-probe/`, read through `src/wizard-assets.ts` against
   `import.meta.url`, so the same code path serves real files in development and
   embedded files in the packaged app). The bundle html is `no-store`; the
   hashed assets below `/assets/` are served immutable. Without a built bundle
   `/` answers 503 with the instruction to run `deno task build:web-probe`;
   `deno task dev` and `deno task dev:web` run that build first.
2. **Probe scaffolding expired** (D0-20, D0-27 — no permanent flags): the
   `CV_UI_PROBE` environment variable, the `/probe/` route and its redirect, the
   **Profielprobe** menu item, the `#probe-root` mount node and the
   revision/presence diagnostics panel are removed. `CV_UI_PROBE` no longer has
   any effect; `/probe/` answers 404, pinned in the packaged proof.
3. **Renamed composition.** `probe.html` → `index.html` (titled **CV-Maker**),
   `probe-main.tsx` → `wizard-main.tsx` mounting `WizardApp` (was `ProbeApp`)
   directly into `<main id="app">`, `probe-app.tsx` → `wizard-app.tsx`,
   `wizard-slice.tsx` → `wizard.tsx` (`Wizard`, was `WizardSlice`),
   `probe-state.ts` → `wizard-state.ts`, `ProbeScreen` → `WizardScreen`.
   `src/constants/probe.ts` is replaced by `src/constants/wizard-bundle.ts`
   (bundle location facts) and `src/constants/harness.ts` (harness facts).
4. **Legacy wizard renderer removed** per §13: `src/ui/index.html`,
   `src/ui/app/` (boot, core, save-coordinator, start, wizard, preview, done,
   shutdown) and `src/ui/fields/` (eleven field files) are deleted, together
   with the generated routes `/app.js` and `/fields.js`, the concatenation logic
   in `src/ui.ts` and the `APP_SCRIPT` constant. The removal criteria were met
   per batch: behaviour parity pinned in the `ui-preact-*` tests, no hidden
   editor dependency (the editor never used `cvFields`/`cvApp` or the generated
   scripts), reviewed separately as this increment. Rollback is a git revert of
   the cutover commit, not a feature flag (D0-27).
5. **The editor keeps working legacy** per §12: `/beheer` serves `beheer.html`
   with the same scripts as before — `/constants.js` (still generated by
   `src/ui-constants.ts`), `question-type.js`, `predicates.js`, `dom.js`,
   `transport.js`, `helpers.js`, `editor.js`, `beheer.js` — all still in
   `src/ui/`. Navigation is unchanged: the menu items **Vragen beheren…** and
   **Terug naar de wizard** navigate the window between `/beheer` and `/`, and
   the editor's own _Naar de wizard_ link targets `/`. Because navigation is a
   full page load in both directions, wizard and editor never share a DOM root
   or a runtime. `tests/char-ui-editor_test.ts` still runs against the real
   editor scripts; `deno task tabcheck` keeps the editor tab-order check (the
   wizard half of that script was implementation-bound to the deleted served
   scripts and is retired; the Preact tabindex facts are pinned in the component
   tests).
6. **Editor-dependent legacy helpers** (D0-22, the named list with the editor
   migration as removal owner): `src/ui/dom.js`, `src/ui/helpers.js`,
   `src/ui/transport.js`, `src/ui/predicates.js`, `src/ui/question-type.js`,
   `src/ui/editor.js`, `src/ui/beheer.js`, `src/ui/beheer.html` and the
   generated `/constants.js` from `src/ui-constants.ts`. These are now
   editor-only at that point; they were removed by the editor migration in §18.
7. **Verification.** `deno task verify` is green. `deno task probe:packaged`
   became `deno task wizard:packaged`: the same packaged proof now targets the
   production route — it clones the built app, hides the repo `dist/web-probe`
   so only embedded files can serve, checks `/` (html, hashed asset, cache
   policy, exact byte size), proves `/probe/` and `/app.js` answer 404, types a
   sentence into the real WKWebView wizard through `InputEvent` dispatches
   (start screen → _Nieuwe cv maken_ → `#veld-basics-name`, focus retained) and
   waits for the debounced autosave in the isolated `.concept.json`. The
   revision/presence assertions of the probe era are retired with the
   diagnostics panel; revision correctness is pinned in
   `tests/ui-preact-wizard_test.ts` and `tests/seam-save-coordinator_test.ts`.

### 17.2 Test retirements in the cutover (D0-24)

Implementation-bound legacy tests retired because parity behaviour is pinned in
the named replacement tests:

| Retired                                                                 | Replacement pinning the behaviour                                                             |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `tests/char-ui-fields-text_test.ts` (text, textarea, year)              | `tests/ui-preact-fields_test.ts`                                                              |
| `tests/char-ui-fields-choice_test.ts` (radio, select, picklist, rating) | `tests/ui-preact-choice-fields_test.ts`                                                       |
| `tests/char-ui-fields-period_test.ts` (date, period)                    | `tests/ui-preact-period-fields_test.ts`                                                       |
| `tests/char-ui-fields-group_test.ts` (repeatable groups)                | `tests/ui-preact-group-fields_test.ts`                                                        |
| `tests/char-ui-fields-photo_test.ts` (photo)                            | `tests/ui-preact-photo-field_test.ts`                                                         |
| `tests/char-ui-wizard_test.ts` (shell, navigation, steps)               | `tests/ui-preact-wizard_test.ts`                                                              |
| `tests/char-ui-autosave_test.ts` (debounce, save-on-step-change)        | `tests/seam-save-coordinator_test.ts`                                                         |
| `tests/char-ui-cards_test.ts` (card shell, check, widths, focusTitle)   | `tests/ui-preact-wizard_test.ts` (card facts at line-level parity) and the field parity tests |
| the `finishWithConfirmation` half of `tests/dialog_test.ts`             | `tests/ui-preact-export-finish_test.ts` (confirmation dialog semantics)                       |
| the wizard half of `scripts/tabcheck.ts`                                | tabindex facts in `tests/ui-preact-*` (structural, per component)                             |

At the wizard cutover, the `confirmDialog` half of `tests/dialog_test.ts` and
`tests/tabindex_test.ts` temporarily stayed because `dom.js` still served the
editor. Those implementation-bound tests were retired with the editor migration;
dialog semantics and tabindex facts are pinned in the Preact component tests.
Two diagnostics assertions inside `tests/ui-preact-wizard_test.ts` (the probe
`<dl>`) were replaced by direct controller/card assertions in the same tests.
One conventions test changed shape: _elk vraagtype heeft een veldbouwer_ (legacy
builders) became _elk vraagtype heeft een Preact-veldcomponent_, pinning that
every `QUESTION_TYPE` is covered by the `AnswerField` dispatch; per-type
behaviour is pinned in the batch parity tests. The legacy screen-registration
test (_de geserveerde app registreert alle schermen_) retired with `/app.js`;
screen behaviour is pinned in the `ui-preact` screen tests.

### 17.3 Remaining gaps after the cutover

1. **Browser storage composition** — the IndexedDB/consent adapter behind the
   save/start/photo ports does not exist; a browser composition currently runs
   without persistence. This is the privacy-and-storage work of phase 5, not a
   wizard-ui gap.
2. **Manual native verification debt** — real close-intent behaviour
   (Cmd+W/close button → shutdown screen → keep/wipe), real Tab order and the
   application menu in the running desktop app. The structural tests pin
   everything automation can pin; the platform facts require one manual pass.
3. ~~Focus containment in dialogs~~ — **resolved**: `ConfirmDialog` now traps
   Tab/Shift+Tab, makes the background inert and restores the opening element;
   structure, Escape and restoration are pinned in `ui-preact-confirm-dialog`.
   Real keyboard movement in WKWebView remains part of manual native evidence.
4. **Windows/WebView2** — all packaged evidence is macOS-only.
5. ~~The editor migration itself~~ — **resolved in §18**: `/beheer` is a Preact
   editor in the production bundle and the legacy editor scripts/tests/routes
   are removed.
6. ~~Build pipeline naming~~ — **resolved**: the npm/Vite toolchain now uses
   `web/`, `dist/web/` and `build:web`; the probe names survive only as
   historical records in `docs/preact-probe.md` and the cutover narrative.
7. ~~The compiled selftest~~ — **resolved**: the smoke test is now a static
   import, so `deno desktop` includes it in the compiled runtime. Broader start
   screen interaction remains manual native verification rather than a compiled
   runtime limitation.
8. ~~One flaky test~~ — **resolved after the cutover**: preact flushes effects
   through a 35 ms `setTimeout` fallback when `requestAnimationFrame` is absent
   (the Deno CLI), so every post-effect assertion raced a fixed wall-clock
   sleep. The harness now installs a deterministic effect scheduler and a
   settling flush, proven stable across six consecutive full-suite runs.

Explicitly not gaps: print styles (nonexistent in both), pdf-lib bundle weight
(split, §17.1 of the S5 batch), a second preview engine (never existed),
bit-identical visuals (structural parity is the designed standard).

## 18. Editor migration — landed ✅

The editor migration completed the removal of the last legacy UI. `/beheer` now
serves the same Vite application shell as `/`; `wizard-main.tsx` chooses
`EditorApp` by pathname, while the desktop menu still performs full-page
navigation between wizard and editor. The editor is a Preact composition of
small typed components over `src/application/question-editor-controller.ts`:

- editing replaces the immutable question-set snapshot and increments the
  controller revision;
- typing never writes the questions file by itself;
- **Opslaan** validates the shape through the existing desktop `saveQuestions`
  handler, increments `version` and stamps `updatedAt` in the application layer;
- recursive group editing uses the same `EditorQuestion` component at every
  depth;
- export/import use the existing question-management handlers and report honest
  success or failure;
- adding and removing steps/questions preserve focus through keyed component
  identity rather than selector hunting.

The desktop runtime boundary is `createBindingsQuestionEditorPort()` in
`src/runtime/desktop/bindings-question-editor-port.ts`. It adapts the native
`loadState`, `saveQuestions`, `exportQuestions` and `importQuestions` bindings
to the editor port. Plain browsers have no question-file access by design, so
`/beheer` renders an explicit Dutch unavailable state with a link back to the
wizard. It does not use or recreate the retired development `POST /api`
transport.

The retired legacy surface is `src/ui/beheer.html`, `src/ui/editor.js`,
`src/ui/beheer.js`, `src/ui/dom.js`, `src/ui/helpers.js`,
`src/ui/predicates.js`, `src/ui/question-type.js`, `src/ui/transport.js`,
`src/ui.ts`, `src/ui-constants.ts`, the generated `/constants.js` route, the
development `POST /api` route and `scripts/tabcheck.ts`. Their behaviour is now
pinned by `tests/ui-preact-editor_test.ts`,
`tests/bindings-question-editor-port_test.ts`, the typed primitive tabindex
tests and the existing question-management/session tests. `src/ui/` now only
contains shared static inputs to the Vite build: `styles.css` and `favicon.svg`.
