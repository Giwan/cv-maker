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

## Roadmap — browser, PWA and open source

Alongside the desktop app there is an approved design direction for a wider
distribution. **Status: design (phase 0) — none of it has been built yet;
product code follows only after separate D0 approval.** The phases and gates are
in [pwa-execution.md](pwa-execution.md); the design documents below are the
source of truth for the design.

- **Static PWA on GitHub Pages.** The same wizard will soon run in the browser
  as an installable progressive web app, without its own backend. Target
  architecture: [pwa-architecture.md](pwa-architecture.md).
- **Desktop continues to exist.** The macOS/Windows apps will be downloaded via
  GitHub Releases; the browser version does not replace the desktop. See
  [distribution.md](distribution.md).
- **Separate public information site** for non-technical users and institutional
  reviewers, with privacy evidence and open-source accountability. See
  [public-site.md](public-site.md).
- **MIT licence as intention**: open source, with prior verification of the
  rights holder and dependency/asset licences.
- **Privacy-first storage.** Temporary will soon be the default: the application
  does not write personal data to persistent storage. Remembering on one's own
  device is explicit opt-in per draft. The precise promises are in
  [privacy-and-storage.md](privacy-and-storage.md), the technical contracts in
  [pwa-contracts.md](pwa-contracts.md) and the evidence per claim in
  [pwa-verification.md](pwa-verification.md). The UI migration to
  Preact/TSX/Vite is in [ui-migration.md](ui-migration.md).

This direction reprioritises the list below: the e-mail item (2) is deferred and
item 3 is now partly built.

---

## Still to do

| # | Feature                                              | Status                                  | Depends on |
| - | ---------------------------------------------------- | --------------------------------------- | ---------- |
| 1 | Finish and test the Windows version                  | ⏳ in progress                          | —          |
| 2 | E-mail with PDF/DOCX before erasing                  | ⏸️ deferred (privacy-first, no backend) | 4 (DOCX)   |
| 3 | Load a previously created CV and continue editing    | ⏳ partly built (reopening pdf works)   | —          |
| 4 | DOCX export                                          | 🔲 design                               | —          |
| 5 | Support for multiple templates                       | 🔲 design                               | —          |
| 6 | Central question management (organisation, e.g. UWV) | 🔲 design                               | —          |

### 1. Finish and test the Windows version

The cross-compile works (`deno task build:all`), but the builds have not yet run
on real machines. To verify on Windows: the export folder and app data folder
paths, the PDF preview in WebView2 (blob URL in an iframe; the fallback option
is `pdfjs-dist` on canvas), the closing flow and the OS text scaling. Then the
acceptance test: an independent user creates a CV on Windows and macOS using
only the instructions.

Acceptance script (from the pilot demonstration):

1. Start the app on a clean computer (no dev tools).
2. Create a CV with a client role-player: text, radio, pick list, period with
   "heden", photo.
3. Close the window → choose to keep the data → restart → "hervatten" → work is
   still there.
4. Export the PDF and point out the file location.
5. Finish → draft is gone; point out the app data folder (draft) and the export
   folder (PDF).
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

> **Partly built.** The chosen form has now been realised, but differently from
> the data file described below: every exported pdf carries the entered data
> along as **embedded attachments** (`cv-data.json` and the photo). On the start
> screen such a pdf can be opened (**Bestaande cv openen**); answers and photo
> are then restored as a draft (`src/cv-import.ts`, `src/ui/app/start.js`). What
> remains open: further verifying behaviour with a meanwhile changed or unknown
> questions file, and the interaction with the new temporary/remember storage
> from the privacy roadmap. The original design text below is preserved as
> context.

As a user I want to load a previously created CV and continue editing it. This
was initially impossible: on finishing the draft is erased and the PDF cannot be
converted back into answers.

The natural form: on export, alongside the PDF also write a **data file** in the
export folder (the answers by `qid`, the same format as the draft). The wizard
gets an option "open existing CV" that reads such a file as a new draft;
afterwards everything can be edited and exported again. The `qid` rules cover
what happens if the questions file has changed in the meantime. To be designed:

- **File form.** Reuse the draft format or a dedicated export envelope as with
  the questions file (§7 of the [data model](data-model.md))? The photo must
  come along — the file name alone in the data file is not enough if the app
  data folder has already been emptied.
- **Privacy.** This file once again contains all personal data; in the export
  folder that is the client's choice, but the finishing flow must make that
  explicit.
- **Reading back from DOCX/PDF** is an alternative without an extra file, but
  lossy and fragile; not preferred.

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

> **Enterprise context.** This item touches the later exploration of an
> organisation portal, which has been delineated as a separate phase 9 in the
> PWA execution (requirements and scoping, no framework or backend choice yet) —
> see [pwa-execution.md](pwa-execution.md). How the enterprise status is
> honestly communicated externally is in [public-site.md](public-site.md).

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
