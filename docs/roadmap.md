# Roadmap - CV-maker

The pilot is finished and the PoC approved - the project continues. Code state:
[architecture.md](architecture.md); design decisions: §10 of the
[data model](data-model.md).

## Pilot - finished ✅

| Step | Content                             | Status                                                            |
| ---- | ----------------------------------- | ----------------------------------------------------------------- |
| 1    | Window + UI↔backend coupling        | ✅ built                                                          |
| 2    | Draft storage + recovery            | ✅ built                                                          |
| 3    | PDF export with two-column template | ✅ built                                                          |
| 4    | Question editor                     | ✅ built                                                          |
| 5    | Wizard design + accessibility       | ✅ built                                                          |
| 6    | Cross-compile + distribution        | ⏳ partly - builds cross-compile, not yet tested on real machines |
| 7    | PoC demonstration                   | ✅ carried out; PoC approved                                      |

## Browser, PWA and open source - repository implementation complete 🧩

The same Preact wizard runs as a static browser/PWA and in the desktop app; the
question editor ships in the same bundle (desktop-only file bindings). Browser
drafts are temporary by default, remembering is explicit opt-in via IndexedDB,
tab ownership uses Web Locks plus BroadcastChannel, PDF import/export works
locally, and the service worker, manifest and combined public-site/application
artefact are built and locally validated.

- **Static PWA** - built and validated at root and `/cv-maker/`. See
  [pwa-architecture.md](pwa-architecture.md).
- **Desktop continues** - macOS/Windows packaging, checksums, metadata and
  protected release workflows exist. See [distribution.md](distribution.md).
- **Public information site** - bilingual Dutch/English content under `site/`,
  assembled into `dist/pages`. See [public-site.md](public-site.md).
- **MIT licence** present; publication and release review remain owner actions.
- **Privacy-first storage** - temporary by default, opt-in remembering per
  draft, withdrawal deletes the stored copy first, storage-aware PWA updates.
  See [privacy-and-storage.md](privacy-and-storage.md),
  [pwa-contracts.md](pwa-contracts.md),
  [pwa-verification.md](pwa-verification.md).

Open items are owner-only/external evidence, not unfinished implementation: real
Pages deployment and custom origin, the real-device install/update matrix,
Windows/WebView2 hardware verification, signing/notarisation, actual GitHub
Releases, and the manual native UX pass (Cmd+Tab, menu, close). See
[pwa-verification.md](pwa-verification.md) §9.

## Still to do 🗺️

| # | Feature                                              | Status                                  | Depends on |
| - | ---------------------------------------------------- | --------------------------------------- | ---------- |
| 1 | Localisation (app, PDF, editor, public site)         | ✅ built                                | -          |
| 2 | Central question management (organisation, e.g. UWV) | 🔲 design                               | 1          |
| 3 | Load a previously created CV and continue editing    | ✅ built                                | -          |
| 4 | Support for multiple templates                       | 🔲 later priority                       | -          |
| 5 | Finish and test the Windows version                  | ⏸️ deferred - the PWA covers Windows    | -          |
| 6 | E-mail with PDF before erasing                       | ⏸️ deferred (privacy-first, no backend) | -          |

DOCX export is dropped: an exported PDF embeds the draft (`cv-data.json`), so
"Bestaande CV openen" already gives the user an editable path back into the
wizard.

### 1. Localisation 🌐

> Design and current behaviour: [localisation.md](localisation.md). Phases 1 and
> 2 landed: the app, PDF, editor and public site ship `nl-NL` and `en-GB`;
> institutional distribution remains under central question management.

Non-Dutch-speaking clients can use the wizard, PDF, editor and public site in
Dutch or British English. The `QuestionSet` is multilingual, app/PDF/editor copy
lives in locale dictionaries, the static public site has matching fragment sets
and routes, and `qid`s stay language-independent so answers and PDF import
survive language switches.

### 2. Central question management (example UWV) 🏢

> Enterprise context: separate future exploration, no framework/backend choice
> yet, not a release-1 blocker. Honest external communication:
> [public-site.md](public-site.md). Design exploration:
> [institutional-distribution.md](institutional-distribution.md). Sequenced
> after localisation (1) so institutions submit a stable multilingual
> `QuestionSet` format.

The questions file lives locally per machine with manual JSON import/export. For
multi-branch organisations, one central source is needed (admin push or network
update) with version control and offline fallback to the last saved file. The
`qid` rules (data model §7) already cover ongoing drafts on update. To be
designed: where the source lives, how workstations authenticate, how an update
rolls out.

### 3. Load a previously created CV - built ✅

Every exported PDF carries the draft as embedded attachments (`cv-data.json`
plus the photo when present). On the start screen, **Bestaande CV openen**
restores answers and photo as a draft. A matching question set opens silently; a
different version of the same set opens with an informative notice; an unknown
set requires an explicit choice before answers are adopted by `qid`. Browser
imports always start temporary and are remembered only after the explicit
storage choice.

### 4. Multiple templates 🎨

> Later priority. Localisation (1) lands first.

Currently one template, hard-coded in `src/pdf/`. The data model (JSON Resume)
and rendering are already separate; a template becomes its own renderer behind
`renderSession`. To be designed: template registration, where the client or
management chooses one, and per-template preview.

### 5. Finish and test the Windows version 🖥️

> **Deferred.** The PWA gives Windows users the same wizard in the browser, so a
> native Windows build is not currently required. Kept here in case a desktop
> build is needed later; removal is a candidate.

The cross-compile works (`deno task build:all`), but builds have not run on real
machines. Verify on Windows: save-location and app-data paths, PDF preview in
WebView2 (blob URL in an iframe; fallback `pdfjs-dist` on canvas), closing flow
and OS text scaling. Acceptance: an independent user creates a CV on Windows and
macOS using only the instructions.

Acceptance script (from the pilot):

1. Start the app on a clean computer (no dev tools).
2. Create a CV with a client role-player: text, radio, pick list, period with
   “heden”, photo.
3. Close → keep data → restart → “hervatten” → work still there.
4. Export the PDF and point out the file location.
5. Finish → draft gone; point out the app data folder (draft) and the chosen
   save location (PDF).
6. Evaluate: time per CV, first reaction of staff and role-player.

Desktop acceptance is manual. For macOS, **development (`deno task dev`) and the
production bundle (`dist/CV-Maker.app`) are assessed separately**. Run
`deno task verify` and `deno task desktop:check` first; use
`deno task desktop:doctor` while the app runs when in doubt about naming. Record
Deno/macOS version, dev or production, date and observation. A successful
metadata/startup check does not tick off these visual steps:

- [ ] Name in Cmd+Tab is `CV-Maker` (dev and production separately).
- [ ] Dock shows the correct name and intended icon (dev and production).
- [ ] Application menu shows the intended name and Quit works (dev and
      production).
- [ ] Save and quit, restart and resume work without a duplicate instance.

For Windows, taskbar/Alt+Tab, icon, window title and quitting are assessed
separately on real hardware. This list stays open until observations are
recorded.

### 6. E-mail with PDF before erasing 📧

> **Deferred.** The privacy-first direction deliberately chooses no backend and
> no sending of CV answers, photos or PDF content to a server. Original
> consideration kept as context.

The app erases the draft on finishing - deliberately, for privacy - so the
exported PDF is all that remains, sitting on the branch office computer. The
client should be able to take the CV along: on finishing, e-mail the PDF as an
attachment before erasing.

To be designed:

- **Sending method.** `mailto:` cannot carry attachments; options are SMTP
  (organisation server, credentials in management) or manual save + send. SMTP
  touches network access and the security model.
- **From address.** Branch-office address or on behalf of the employee?
- **Privacy.** The client e-mail address is already a wizard field; after
  sending, everything is erased as now. The sent mail falls outside the app.
  That must be explicit.
- **Order:** mail and confirm success first, only then erase. A failed send must
  not erase the draft.

### Smaller v2 ideas 💡

- 24-hour privacy timer: the app closes after at most 24 hours and erases the
  data.
- Encryption of the draft file.
