# Institutional distribution - design exploration

> Proposal for linking browser installations to an institution. Institutional
> routing and central question rollout are not implemented. No decision is taken
> here; desktop distribution remains out of scope. This work is sequenced after
> localisation ([localisation.md](localisation.md)) so institutions submit a
> stable multilingual `QuestionSet` format.

## Goal and constraints 🎯

Institutions need their workstations to use a centrally managed question set.
The proposed distribution uses static files and reviewed git submissions,
without accounts or a backend processing CV content.

| Tier                | Configuration                              | Update responsibility                                                         |
| ------------------- | ------------------------------------------ | ----------------------------------------------------------------------------- |
| Public app          | Default question set                       | Maintainer publishes; browser update lifecycle applies                        |
| Institution subpath | Institution question set on shared hosting | Maintainer reviews and publishes; offline clients may retain an older version |
| Fork/self-host      | Institution controls its own deployment    | Institution merges upstream, rebuilds and redeploys                           |

## Institution context through the URL 🔗

Proposed routing uses `<app-base>/<institution>/`. In the combined artefact,
`<app-base>` is `<site-base>/app/`, giving `/app/<institution>/` on a custom
domain or `/cv-maker/app/<institution>/` on the project subpath.
[`build-pages-artifact.ts`](../scripts/build-pages-artifact.ts) uses
[`PAGES_APP_PREFIX`](../src/constants/artifacts.ts) to place the app there. The
target origin remains the dedicated custom domain in
[distribution.md](distribution.md).

Staff could bookmark an institution URL or install its PWA. This selects public
configuration; it does not authenticate staff, enrol a managed device or
restrict access. Institutions requiring confidential question sets need a
different hosting or access-control design.

The proposed build emits a real `index.html` per institution, sharing
application assets and carrying data-only bootstrap configuration. Direct links
and reloads must work without server rewrites. Per-institution manifests could
supply distinct `id`, `start_url` and `scope` values; installation behaviour
requires real-browser verification. The current public manifest scopes the whole
app subtree, so co-installation and link capture with overlapping institution
scopes need testing.

## Technical prerequisites 🧩

### Question loading and compatibility

Startup and draft resumption need compatibility handling before adopting
institution questions. [`wizard-app.tsx`](../src/ui-preact/wizard-app.tsx)
currently creates the session synchronously with `defaultQuestions()`.
[`resumeStoredDraftInternal()`](../src/runtime/browser/browser-storage-coordinator.ts)
adopts the stored concept without checking its question-set identity or version.

[`question-compatibility.ts`](../src/application/question-compatibility.ts)
provides reusable classification and reference-adoption helpers. Its integration
is currently in [`use-pdf-import.ts`](../src/ui-preact/use-pdf-import.ts), not
startup. Required work includes asynchronous question loading, validation,
startup/resume checks and explicit loading/failure states. Preserve stable `qid`
values and obtain user agreement before adopting answers from an unknown set.

Every institution needs a distinct, stable `QuestionSet.id`; copying the default
set's ID would falsely classify it as the same set. Cross-tier PDF import can
reuse the existing `unknownSet` choice: a PDF from institution A opened in the
public app or institution B requires explicit adoption into the active set. That
transfers answers by `qid`; it does not recreate the original institution's
questions.

### Browser question editor

The controller is runtime-neutral, but a browser editor needs more than file
import/export. [`EditorApp`](../src/ui-preact/editor-app.tsx) uses
`loadQuestions`, `saveQuestions`, `exportQuestions` and `importQuestions`.
Saving calls `prepareSave()` to increment the version and timestamp; exporting
expects a disk `path` and does not save current edits first.

Define what Dutch “Opslaan” and “Exporteren” mean, including local persistence,
unsaved edits, version increments and honest download status. Add an identity
flow that assigns an institution ID on creation and protects it during routine
editing. Separate reusable parsing, validation and diff logic from filesystem
operations in [`questions-io.ts`](../src/questions-io.ts).

[`wizard-main.tsx`](../src/ui-preact/wizard-main.tsx) currently matches the
absolute `/beheer` pathname. The proposed editor needs base-aware routing and a
real static HTML entrypoint for direct navigation on Pages.

### Service worker and offline behaviour

The worker belongs at `<app-base>/sw.js`, with scope covering the app subtree.
Changes are needed in
[`register-service-worker.ts`](../src/ui-preact/register-service-worker.ts) and
[`web/vite.config.js`](../web/vite.config.js):

- Registration currently resolves `./sw.js` against the page URL. Institution
  pages would request a missing worker beneath their own subpath. Resolve
  against the configured app base instead.
- Navigation fallback currently returns the public `index.html`. Cache the
  visited institution entrypoint and its question version together; offline
  reload must preserve institution context or show an explicit unavailable
  state.
- The build currently precaches every output file and hashes all of them into
  the worker cache version. Including institution files there would download all
  sets for everyone and trigger a shared app update when any institution
  changes.
- Prefer evaluating content-hashed question JSON referenced by institution HTML,
  cached on demand for visited institutions. Separate institution-content
  updates from app-shell updates, retain compatible offline assets and define
  cache cleanup. This caching design remains unimplemented.

### Same-origin coordination

Subpaths share origin-level storage and coordination. Namespacing can organise
records, but cannot prevent same-origin scripts from accessing them. Use
separate origins where institutions require a browser security boundary.

- Remembered drafts share IndexedDB and appear in the shared draft list. Choose
  filtering or explicit labelling by question-set identity, and check
  compatibility before resuming a draft from another institution.
- [`browser-tab-lock.ts`](../src/runtime/browser/browser-tab-lock.ts) and
  [`browser-tab-channel.ts`](../src/runtime/browser/browser-tab-channel.ts) use
  fixed names. Public and institution tabs therefore compete for ownership
  today. Decide whether ownership stays origin-wide or becomes
  institution-specific; changing it requires checking every shared write and
  takeover operation.

## Proposed build and validation boundary 🧪

A proposed source layout is `institutions/<slug>/`, containing reviewed question
JSON and data-only metadata. The build would validate inputs, emit institution
entrypoints/manifests and hashed question files, then include them in the
combined artefact and checksum inventory. Keep these files outside the
indiscriminate app-shell precache described above.

Proposed PR checks:

- Run `validateQuestionSet()`; enforce valid URL slugs and unique, stable IDs
  derived from the slug under a documented naming rule. Reject the default ID.
- Compare against the published set: changed questions require a monotonically
  increasing version; review `qid` continuity and identity changes explicitly.
- Reject executable markup and unexpected fields. Require human review for PII,
  confidential content and question wording; automated checks cannot prove their
  absence.
- Keep bootstrap values data-only. A JSON script block needs HTML-safe
  serialisation, including escaping closing-script sequences. Validate any
  branding colours against an allowlist; never interpolate raw HTML or arbitrary
  CSS. Check the result against the app's CSP constraints.

Extend checks behind `deno task pwa:check` and `deno task pages:check` for both
custom-domain and project-subpath layouts. Cover direct editor/institution
links, offline reload, content updates without unrelated institution downloads,
missing configuration, cross-institution drafts/PDFs and tab takeover. Record
real-browser installation, overlapping manifest scope and update evidence
separately; current checks do not establish these proposed behaviours.

## Publication and self-hosting 📦

Proposed rollout: an institution exports its questions, submits a PR, and the
maintainer reviews and publishes the static artefact. Clients use the approved
version once their content-update flow succeeds. This is a curated process, with
maintainer workload per institution; no self-service portal is proposed.

The MIT licence permits a fork and self-hosting. Keeping institution
configuration separate from application changes should reduce merge conflicts,
without eliminating them. The institution owns upstream merges, HTTPS, integrity
checks and redeployment. Subscribe to upstream GitHub Releases for update
awareness and agree who assesses privacy/security fixes; notifications do not
apply fixes automatically.

Self-hosted builds need the matching deployment base and worker scope. Run
`deno task pwa:check` and, for the combined artefact, `deno task pages:check`,
plus checks on the actual deployment. Follow [distribution.md](distribution.md)
for hosting limits and release evidence.

## Product and governance decisions ✅

- Is configuration limited to questions, or does it include approved branding?
- What should users see when institution configuration is removed, renamed or
  unavailable? Avoid silently switching their active question set.
- Which maintainer reviews submissions, and which institution representative
  approves publication of its public questions?
- Which draft-list and tab-ownership policy supports shared workstations?
  Confirm it alongside the technical changes above.

## References 📖

- [central-question-management.md](roadmap/open/central-question-management.md)
  - central question management
- [distribution.md](distribution.md) - hosting, base paths and release evidence
- [pwa-architecture.md](pwa-architecture.md) - runtime and origin boundaries
- [pwa-contracts.md](pwa-contracts.md) - storage, export and update contracts
- [privacy-and-storage.md](privacy-and-storage.md) - shared-device risks and
  limits
- [data-model.md](data-model.md) - question-set identity and `qid` rules
- [public-site.md](public-site.md) - external enterprise claims
