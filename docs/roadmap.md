# Roadmap — CV-maker

_The pilot is finished and the PoC has been approved — the project continues.
This document tracks progress: what the pilot delivered and what still needs to
be done. The current state of the code is in [architecture.md](architecture.md)
and the design decisions in §9 of the [data model](data-model.md)._

---

## Pilot — finished

| Step | Content                             | Status                                                            |
| ---- | ----------------------------------- | ----------------------------------------------------------------- |
| 1    | Window + UI↔backend coupling        | ✅ built                                                          |
| 2    | Draft storage + recovery            | ✅ built                                                          |
| 3    | PDF export with two-column template | ✅ built                                                          |
| 4    | Question editor                     | ✅ built                                                          |
| 5    | Wizard design + accessibility       | ✅ built                                                          |
| 6    | Cross-compile + distribution        | ⏳ partly — builds cross-compile, not yet tested on real machines |
| 7    | PoC demonstration                   | ✅ carried out; PoC approved                                      |

---

## Browser, PWA and open source — repository implementation complete

The browser/PWA roadmap has been implemented as far as this repository and the
available macOS development environment allow. The same Preact wizard now runs
as a static browser/PWA and in the desktop app; the question editor is part of
the same production bundle (desktop-only file bindings). Browser drafts are
temporary by default, explicit remembering uses IndexedDB, tab ownership uses
Web Locks plus BroadcastChannel, PDF import/export works locally, the service
worker and manifest are built, and the combined public-site/application artefact
is validated locally.

- **Static PWA for GitHub Pages.** Built and locally validated at root and
  project-subpath locations. Architecture:
  [pwa-architecture.md](pwa-architecture.md).
- **Desktop continues to exist.** macOS/Windows packaging, checksums, metadata
  and protected release workflows exist. See [distribution.md](distribution.md).
- **Separate public information site** exists under `site/` and is assembled
  with the app in `dist/pages`. See [public-site.md](public-site.md).
- **MIT licence** is present in the repository; publication and release review
  remain owner actions.
- **Privacy-first storage** is implemented for the browser: temporary by
  default, remembering as explicit opt-in per draft, withdrawal by deleting the
  stored copy first, and storage-aware PWA updates. The promises are in
  [privacy-and-storage.md](privacy-and-storage.md), the contracts in
  [pwa-contracts.md](pwa-contracts.md) and the evidence in
  [pwa-verification.md](pwa-verification.md).

Only owner-only/external evidence remains open: real GitHub Pages deployment and
custom origin, the real-device install/update matrix, Windows/WebView2 hardware
verification, macOS/Windows signing and notarisation, publication of actual
GitHub Releases, and the manual native UX pass (Cmd+Tab, menu and close
behaviour). These are evidence/release blockers, not unfinished implementation
work in this repository.

The direction still reprioritises the list below: the e-mail item (2) remains
deferred and item 3 is built.

---

## Still to do

| # | Feature                                              | Status                                  | Depends on |
| - | ---------------------------------------------------- | --------------------------------------- | ---------- |
| 1 | Finish and test the Windows version                  | ⏳ in progress                          | —          |
| 2 | E-mail with PDF/DOCX before erasing                  | ⏸️ deferred (privacy-first, no backend) | 4 (DOCX)   |
| 3 | Load a previously created CV and continue editing    | ✅ built                                | —          |
| 4 | DOCX export                                          | 🔲 design                               | —          |
| 5 | Support for multiple templates                       | 🔲 design                               | —          |
| 6 | Central question management (organisation, e.g. UWV) | 🔲 design                               | —          |

### 1. Finish and test the Windows version

The cross-compile works (`deno task build:all`), but the builds have not yet run
on real machines. To verify on Windows: the chosen save location and app data
folder paths, the PDF preview in WebView2 (blob URL in an iframe; the fallback
option is `pdfjs-dist` on canvas), the closing flow and the OS text scaling.
Then the acceptance test: an independent user creates a CV on Windows and macOS
using only the instructions.

Acceptance script (from the pilot demonstration):

1. Start the app on a clean computer (no dev tools).
2. Create a CV with a client role-player: text, radio, pick list, period with
   "heden", photo.
3. Close the window → choose to keep the data → restart → "hervatten" → work is
   still there.
4. Export the PDF and point out the file location.
5. Finish → draft is gone; point out the app data folder (draft) and the
   consciously chosen save location (PDF).
6. Evaluate: time per CV, first reaction of staff and role-player.

Desktop acceptance remains a separate, manual step. For macOS, **development
(`deno task dev`) and the production bundle (`dist/CV-Maker.app`) are assessed
separately**. Run `deno task verify` and `deno task desktop:check` beforehand;
use `deno task desktop:doctor` while the app in question is running when in
doubt about naming. Note Deno/macOS version, dev or production, date and
observation. A successful metadata/startup check does not tick off these visual
steps:

- [ ] Name in Cmd+Tab is `CV-Maker` (dev and production separately).
- [ ] Dock shows the correct name and the intended icon (dev and production).
- [ ] Application menu shows the intended name and Quit works (dev and
      production).
- [ ] Save and quit, restart and resume work without a duplicate instance.

For Windows, taskbar/Alt+Tab, icon, window title and quitting are assessed
separately on a real Windows machine. The macOS tasks give no native success
there and do not replace this acceptance. This list remains open until the
observations in question have actually been recorded.

### 2. E-mail with PDF/DOCX before erasing

> **Reprioritised: deferred.** The privacy-first direction (see the roadmap
> above and [privacy-and-storage.md](privacy-and-storage.md)) deliberately
> chooses no backend and no sending of CV answers, photos or pdf content to a
> server. Sending e-mail from the app breaks with that and is therefore deferred
> until there is a design that fits within that promise. The original
> consideration below is preserved as context.

The app erases the draft on finishing — deliberately, for privacy. As a result
the exported PDF is the only thing that remains, and it sits on the computer of
the branch office. The client must also be able to take the CV along themselves:
on finishing, send an e-mail with the PDF (and soon the DOCX) as an attachment,
before the data is erased.

This is the first feature that breaks through the offline starting point. To be
designed:

- **Method of sending.** A `mailto:` link cannot carry attachments, so the
  choice is: integrate SMTP (the organisation's server, with login details in
  management) or save the file first and have the mail sent manually. SMTP
  requires network access and management of credentials — that touches the
  permissions and the security model.
- **From address.** Does the branch office send (one organisation address) or on
  behalf of the employee?
- **Privacy.** The client's e-mail address is already a field in the wizard;
  after sending we erase everything as now. The sent mail itself falls outside
  the app — that must be explicit in the privacy consideration.
- **Order when finishing:** first mail and confirm that it succeeded, only then
  erase. A failed send must not erase the draft.

### 3. Load a previously created CV and continue editing

**Built.** Every exported PDF carries the entered data as embedded attachments
(`cv-data.json` and, when present, the photo). On the start screen such a PDF
can be opened (**Bestaande cv openen**); answers and photo are restored as a
draft. A matching question set opens silently, a different version of the same
set opens with an informative notice, and an unknown set requires an explicit
choice before answers are adopted by `qid`. Browser imports always start
temporary; they are remembered only after the explicit storage choice.

### 4. DOCX export

Alongside the PDF, export an editable Word document, from the same JSON Resume
document as source. Organisations that post-process CVs or cast them into their
own house style have no use for a PDF. Open choice: format choice on finishing
(PDF, DOCX or both) and which docx library fits in Deno without npm
infrastructure.

### 5. Support for multiple templates

Currently there is one template, hard-coded in `src/pdf/`. The separation
between data model (JSON Resume) and rendering already exists; a template then
becomes its own renderer behind the shared entry point `renderSession`. To be
designed: how templates are registered, where the client or management chooses
one, and how the preview works per template.

### 6. Central question management for an organisation (example UWV)

> **Enterprise context.** This item is a separate future exploration with no
> framework or backend choice yet; it is not a release-1 blocker. How the
> enterprise status is honestly communicated externally is in
> [public-site.md](public-site.md).

Currently the questions file lives locally per machine and import/export goes
manually via JSON files. For an organisation with multiple branch offices, one
central source is needed from which workstations fetch the questions file (admin
push or network update), with version control and an offline fallback to the
last saved file. The `qid` rules (§7 of the [data model](data-model.md)) already
cover what happens to ongoing drafts on an update. To be designed: where the
source lives (network share, internal server), how workstations authenticate and
how an update is rolled out.

### Smaller v2 ideas

- 24-hour privacy timer: the app closes after at most 24 hours and erases the
  data.
- Encryption of the draft file.
