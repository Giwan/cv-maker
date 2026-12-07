# PWA execution — work packages, gates and collaboration

> ✅ **Status: repository-scope implementation complete.** The desktop Preact
> wizard/editor, conscious browser storage, multi-tab coordination, static PWA,
> native desktop save dialog, public information site and combined Pages
> artifact are implemented and locally verified. Real deployment, installation,
> Windows hardware, signing, publication and named-review evidence remain
> explicit owner-only blockers. This file is the execution tracker: update the
> gate table, decision register and execution board in the same commit as the
> work they describe.

Legend: 🎯 goal · ✅ decided · ❓ open decision · ⚠️ caveat/honest limit · 🚧
not built yet · 🔒 privacy · 📦 distribution · 🧪 verification · 🧩 architecture

Execution rules only. Sources of truth:
[privacy-and-storage.md](privacy-and-storage.md) for data, trust, consent and
wipe states; [pwa-contracts.md](pwa-contracts.md) for DTOs, snapshots, actions,
capabilities, errors and runtime boundaries. On conflict, those sources win.

## 🎯 Phases, dependencies and measurable gates

| Gate | Phase                           | Measurable evidence                                                                                                                                                                       |
| ---- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D0   | Design review                   | Docs reviewed; register decided/deferred with owner; separate approval; no product code.                                                                                                  |
| D1   | Baseline                        | `verify` green; synthetic characterisation of fields/groups/photo/navigation/PDF both ways; one real browser test.                                                                        |
| D2   | App boundaries                  | Flows green via new contracts; no broad application `ctx`; PDF regression green; legacy UI usable.                                                                                        |
| D3   | Preact/TSX/Vite proof           | Slice in real WKWebView/browser; desktop assets included; TSX checks active; offline PDF without `/api`; size/ergonomics recorded.                                                        |
| D4   | Wizard migration                | Desktop/browser parity green, including Downloads-default save dialog/picker/fallback; no permanent parallel legacy wizard; behaviour tests replace implementation tests first.           |
| D5   | Conscious storage               | Temporary mode leaves no personal data in indexed/local/session/cookie/cache storage; remembered drafts resume; revoke/wipe race-safe; failure never claims success.                      |
| D6   | Static PWA                      | Applicable path proofs pass; offline flow after first load; update keeps work; `/api` absent; real Pages paths/headers/cache validated.                                                   |
| D7   | Public site                     | Static links/downloads correct; claims match evidence; institutional links real; reviewer named.                                                                                          |
| D8   | Integrated release              | Prior gates green; clean macOS/Windows packages pass on real systems; checksums/commit/notices complete; evidence in [pwa-verification.md](pwa-verification.md); signing/limits explicit. |
| D9   | Organisation/portal exploration | Requirements documented separately; no release-1/backend scope smuggled in; not a release blocker.                                                                                        |

```mermaid
flowchart TD
  D0[D0] --> D1[D1] --> D2[D2] --> D3[D3]
  D3 --> E[E fields] --> D4[D4]
  D3 --> F[F screens] --> D4
  D4 --> D5[D5] --> D6[D6] --> D8[D8]
  D0 --> I[I site] --> D7[D7] --> D8
  B[B/J verification] -. continuous .-> D8
```

Runtime adapters may run in parallel after stable D2 contracts. Consent is
integrated only after UI parity, never as a hidden migration effect.

## 🧩 Work packages and exclusive ownership

One owner per file group; never two agents in one shell/controller/config.
Contract changes go through A. Other files are read-only to each package.

| Package                    | Exclusive area                                                                  | Starts                  |
| -------------------------- | ------------------------------------------------------------------------------- | ----------------------- |
| A Architecture/integration | contracts, types/constants, composition, deno/Vite config, lockfiles, workflows | phase 0                 |
| B Characterisation/PDF     | behaviour/PDF fixtures, pure render/import boundaries                           | D0; extraction after D1 |
| C Application controller   | `src/application/`, snapshots/actions, race coordination                        | D1 + contracts          |
| D UI platform/proof        | Preact shell/primitives, DOM ownership, proof entries                           | D2                      |
| E Field components         | agreed TSX fields/tests                                                         | D3 + stable props       |
| F Screen components        | wizard/start/preview screens; no stores/`ctx`                                   | D3, with E              |
| G Browser storage/PWA      | browser store, worker/Pages artefact; no UI/native files                        | contracts after D2      |
| H Desktop/distribution     | native session/store, editor navigation, package acceptance                     | D2                      |
| I Public site/evidence     | `site/`, content/distribution proposals; no app state                           | D0 + scope              |
| J Independent verification | own tests/findings; no hidden product fixes                                     | D0, continuous          |

## Active execution board

Goal selected on 6 December 2026: complete the full browser/PWA roadmap as far
as this repository and the available macOS development environment allow.
Owner-only actions — account creation, custom-domain configuration, publication,
signing identities, reviewer appointment and real Windows hardware — are
evidence blockers rather than silently completed work.

| Workstream                        | Current target                                                                                | Status            | Evidence / next step                                                                                                                                                                                                                                                       |
| --------------------------------- | --------------------------------------------------------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tracking and scope                | Keep this file current as the single execution board                                          | ✅ passed — local | Board, decision register and verification snapshot are current through the local implementation checkpoint                                                                                                                                                                 |
| Conscious browser storage         | Implement temporary-by-default storage, opt-in remembering, resume, revoke and wipe semantics | ✅ passed — local | IndexedDB store, coordinator, UI opt-in/resume/revoke, single-writer Web Lock ownership, takeover/read-only UI and stale-write protection built; automated tests plus two-tab Chromium evidence collected; broader matrix rows remain in verification                      |
| Static PWA                        | Produce the static app, manifest, icons, service worker, offline and update flow              | ✅ passed — local | Static bundle, manifest, icons, precaching worker, offline smoke, storage-aware user-controlled update and repeatable root/subpath artifact checks pass; public Pages/install/rollback evidence remains owner-only                                                         |
| Remaining UI migration debt       | Naming cleanup and automatable native checks                                                  | ✅ passed — local | Editor migrated; legacy UI, probe naming and compiled-selftest limitation removed; real keyboard/menu/close evidence remains owner-only manual verification                                                                                                                |
| Export and distribution behaviour | Downloads-default export destinations and honest outcome evidence                             | ✅ passed — local | Browser picker/fallback and desktop native save dialog implemented; real macOS/Windows dialog evidence remains manual/owner verification                                                                                                                                   |
| Public information site           | Static site within repository scope, with claims limited to proven behaviour                  | ✅ passed — local | Seven scriptless Dutch pages implemented under `site/`; combined `dist/pages` artifact has exact-file/link/checksum and root/subpath serving checks; real publication URLs/reporting channel remain owner-only                                                             |
| Verification and release evidence | Automated tests plus packaged macOS evidence; explicitly separate external/manual blockers    | ✅ passed — local | 554 automated tests, static PWA check, combined Pages-artifact check, macOS desktop compile/codesign, release packaging and release assembly all pass locally; workflow definitions exist but have not yet run in GitHub Actions; external matrix below remains owner-only |

## Local verification snapshot — 7 December 2026

| Evidence                    | Result                                                                                           | Honest boundary                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `deno task verify`          | formatting, lint, typecheck and **554 tests** passed                                             | automated and structural evidence only                                                         |
| `deno task pwa:check`       | static PWA passed root and `/simplecv/` checks, 8 files                                          | not real GitHub Pages headers, HTTPS or cache behaviour                                        |
| `deno task pages:check`     | combined artifact passed root and `/simplecv/` checks, 23 files, exact file set and checksums    | not a deployed public site or activated release URLs                                           |
| `deno task build`           | macOS app compiled, bundled and ad-hoc codesigned successfully                                   | compile/codesign success is not proof of real dialog UX, installation or Gatekeeper acceptance |
| `deno task release:package` | macOS zip/dmg, platform metadata and SHA-256 checksums generated locally                         | unsigned artefacts; not published; not Windows evidence                                        |
| release assembly fixture    | platform artefacts merged into aggregate metadata and a verified checksum file                   | fixture used the local macOS artefact only; the real matrix has not run                        |
| Chromium evidence           | IndexedDB remember/resume/revoke, offline smoke and two-tab takeover/stale-write paths exercised | Chromium is not Safari/Firefox or a real installed-PWA matrix                                  |

Owner-only or external evidence still open: real GitHub Pages deployment and
custom origin, real install/update/rollback matrix, real macOS save-dialog UX,
Windows/WebView2 hardware verification, signing/notarisation, public Releases,
DNS/account changes, reviewer appointment and final public reporting channel.
These are blockers to release claims, not hidden implementation tasks.

## Task briefing and definition of done

Each briefing states goal/non-goals, document/contract version and gate, exact
readable/writable files, invariants, synthetic fixtures and commands.

Done means:

- small named functions/components; TSX follows project rules: types in
  `src/types/`, constants in `src/constants/`, no code comments, Dutch UI text
  until i18n;
- `deno task verify` plus briefing commands green;
- handover lists diff, actual commands/results, documentation impact,
  limitations and integration needs;
- docs and code agree; no stale promises in `README.md`/`architecture.md`;
- J independently reviews behaviour and claims.

No pushing, publishing, signing/account changes, deletion of existing files/user
data, or weakening security/workflow rights without separate explicit
permission.

## 🧪 Verification commands

| Status              | Command/task                                            | Use                                                 |
| ------------------- | ------------------------------------------------------- | --------------------------------------------------- |
| Existing, mandatory | `deno task verify`                                      | fmt, lint, typecheck, tests, conventions scan       |
| Existing macOS      | `deno task desktop:check`, `deno task desktop:doctor`   | desktop runtime/build/lifecycle changes             |
| Existing, probe     | TSX typecheck in `deno task check`                      | probe TSX below `src/` typechecked                  |
| Existing, probe     | `build:web`, `preview:web`                              | isolated static probe output                        |
| Working             | `build:web`, `site:build`, `pages:build`, `pages:check` | static outputs and combined artifact validation     |
| Proposed 🚧         | `test:browser`, `test:pwa`                              | isolated profiles/servers; no added `verify` rights |

Prove proposed tasks in their phase before documentation calls them working.

## Documentation and conflicts

Each implementation phase updates `README.md`, `architecture.md` and domain docs
together. [pwa-verification.md](pwa-verification.md) maps implementation rule →
test/evidence; unrun tests stay open. Track gates here as `🔲 open`,
`⏳ in progress`, `✅ passed` + date. Public-site copy may only repeat proven
claims.

1. Never change shared contracts independently.
2. Report conflicts to A with a concrete proposal.
3. A first updates the contract/privacy document after review.
4. Implementations then follow the document.
5. Undocumented deviation is an implementation error.

## D0 decision register (central)

This is the only status list; owner documents hold context. Owner keys: privacy
= `privacy-and-storage.md`; verification = `pwa-verification.md`; architecture =
`pwa-architecture.md`; ui = `ui-migration.md`; distribution = `distribution.md`;
site = `public-site.md`.

Settled during harmonisation, not open design questions: question-set version
semantics, export-result honesty, the wipe-action matrix, browser editor outside
release 1. Export save-dialog direction is in
[distribution.md](distribution.md). `✅ prov.` means provisionally settled; `⏸`
means explicitly deferred.

| Id    | Question           | Proposed direction                                                 | Owner doc    | Status     |
| ----- | ------------------ | ------------------------------------------------------------------ | ------------ | ---------- |
| D0-01 | Active concept     | One active per origin; drafts resumable                            | privacy      | ✅ decided |
| D0-02 | Tab coordination   | Exclusive Web Lock + BroadcastChannel takeover/release             | privacy      | ✅ decided |
| D0-03 | Photo layout       | Separate IndexedDB record; wipe both                               | privacy      | ✅ prov.   |
| D0-04 | Conflict UI        | Continue by qid or cancel                                          | privacy      | ❓         |
| D0-05 | Draft summary      | Time/progress only                                                 | privacy      | ❓         |
| D0-06 | Persist request    | Ask; never promise permanence                                      | privacy      | ❓         |
| D0-07 | Transition matrix  | Matrix as documented                                               | privacy      | ✅ settled |
| D0-08 | Browser harness    | D1 probe; isolated tasks                                           | verification | ❓         |
| D0-09 | Canary coverage    | Binary/text markers; network layer                                 | verification | ❓         |
| D0-10 | Tab-test clocks    | Injectable clock; real smoke only                                  | verification | ❓         |
| D0-11 | PDF assertions     | Text/attachments/pages/photo size                                  | verification | ❓         |
| D0-12 | Evidence artefacts | Synthetic; CI artefacts private                                    | verification | ❓         |
| D0-13 | Browser matrix     | Fix at D8 on current versions                                      | verification | ❓         |
| D0-14 | Folder names       | One integrator confirms proposal                                   | architecture | ❓         |
| D0-15 | Dev `/api`         | Removed with the legacy editor; production browser never uses it   | architecture | ✅ decided |
| D0-16 | Vite toolchain     | Probe pins/facts recorded; decision ready for review               | architecture | ❓         |
| D0-17 | Contract names     | `InitialRuntimeState`/`ExportResult`                               | architecture | ✅ settled |
| D0-18 | First slice        | Probe proves Profile summary only                                  | ui           | ❓         |
| D0-19 | TSX scanner        | Probe TSX scanning/typecheck active                                | ui           | ❓         |
| D0-20 | Legacy entry       | Probe expired; `/` serves the Preact wizard                        | ui           | ✅ decided |
| D0-21 | Lifecycle          | Write during interaction, not unload                               | ui           | ❓         |
| D0-22 | Editor helpers     | Named list in ui-migration §17.1; owner: editor migration          | ui           | ✅ decided |
| D0-23 | Desktop editor     | Isolated legacy entry on `/beheer`, as implemented in the cutover  | ui           | ✅ decided |
| D0-24 | Legacy tests       | Retirements documented per file in ui-migration §17.2              | ui           | ✅ decided |
| D0-25 | D3 criteria        | Probe report records size/UX and remaining assets/pdf-lib evidence | ui           | ❓         |
| D0-26 | Editor copy        | Release exclusion fixed; copy open                                 | ui           | ❓         |
| D0-27 | Fallback           | No flags; rollback is a git revert of the cutover                  | ui           | ✅ decided |
| D0-28 | Repo owner/name    | Owner arranges with Pages setup                                    | distribution | ⏸ owner    |
| D0-29 | Target origin      | Dedicated custom domain                                            | distribution | ✅ decided |
| D0-30 | Site/app origins   | Weigh shared-storage impact                                        | distribution | ❓         |
| D0-31 | Base-path truth    | One input for manifest/worker/links                                | distribution | ❓         |
| D0-32 | Install polish     | End goal fixed; v1 depth open                                      | distribution | ❓         |
| D0-33 | Routing            | Internal state; direct links real files                            | distribution | ❓         |
| D0-34 | Meta-CSP           | Determine/test in target browsers                                  | distribution | ❓         |
| D0-35 | Update prompt      | Notify; user chooses reload moment                                 | distribution | ❓         |
| D0-36 | Package matrix     | Only built and tested artefacts                                    | distribution | ❓         |
| D0-37 | Signing            | Decide per platform late                                           | distribution | ⏸ late     |
| D0-38 | Release identity   | SHA256SUMS, tag/commit, labels                                     | distribution | ❓         |
| D0-39 | Self-hosting       | Test minimum; rest hoster-owned                                    | distribution | ❓         |
| D0-40 | Deploy approvals   | Protected environment/reviewers                                    | distribution | ❓         |
| D0-41 | Site build         | HTML/Markdown unless Astro justified                               | site         | ❓         |
| D0-42 | Page scope         | Minimum scope in site doc                                          | site         | ❓         |
| D0-43 | Reporting channel  | Public channel; no backend form                                    | site         | ❓         |
| D0-44 | Content reviewer   | Named before publication                                           | site         | ❓         |
| D0-45 | Fictional examples | Clearly fictional personas/screens                                 | site         | ❓         |
| D0-46 | Linked platforms   | Tested only; rest marked untested                                  | site         | ❓         |

## Phase boundary and status

The static PWA composition is partly built, while public deployment evidence
remains open. The desktop cutover has landed: the Preact wizard is the
production truth on `/` and the legacy wizard renderer is removed (ui-migration
§17). The browser runtime now covers session-only photos, local preview/export
without `/api`, conscious IndexedDB storage, single-writer tab coordination and
the static service-worker foundation. Public deployment/install evidence,
update-rollback evidence remain open. No approval here authorises pushing,
publishing or account changes. D3: ✅ passed locally; D9: 🔲 separate
exploration.
