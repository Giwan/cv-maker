# Technical Architecture Document — CV-maker PoC

_Design document from the pilot phase: the reasoning behind the app, recorded
before the build. The described choices have been built; the current state of
the code is in [architecture.md](architecture.md), the data contracts in the
[data model](data-model.md) and the design decisions in §9 thereof. This
document is no longer maintained._

---

## 1. In brief

The pilot is a **proof of concept**: showing how the input works, how the design
feels and how easily a client, with the help of staff, creates a Dutch CV. The
app must be functional, but deliberately lean: one template, PDF export, no
superfluous features.

The app is a small desktop program that runs locally on the computer (Windows
and macOS). Everything stays on that computer: nothing is sent or put online.
Work cannot simply be lost — the app automatically saves the current entry work
as a draft file and erases it as soon as the session is finished. When closing
the app, the app explicitly asks whether the data may be erased; only after
confirmation does it disappear. Only the exported CV file then remains, in one
fixed folder. The CV itself follows the [JSON Resume](https://jsonresume.org)
schema (`schema.json`).

---

## 2. Architecture

```
Branch office computer (Windows / macOS)
└── CV-maker desktop app (Deno ≥ 2.9, "deno desktop")
    ├── Webview window  ◄── OS-native browser engine, localhost-only
    │   ├──  Wizard: input screens for the client
    │   └──  Question editor: management screen for questions (see §3.4)
    │        └── import/export of cv-vragen.json
    └── Deno runtime (TypeScript)
        ├── win.bind(): in-process coupling with the webview (no REST)
        ├── draft storage: 1 JSON file, autosave (app data folder)
        ├── PDF generation (pdf-lib) → export folder
        ├── cv-vragen.json (app data folder; default baked into the build)
        └── cv data model = JSON Resume (schema.json)
```

No internet needed, no server, no database. The app's internal server listens
exclusively on the device itself (127.0.0.1) and is by design not reachable from
outside.

---

## 3. Components _(technical)_

### 3.1 Runtime

| Component           | Choice                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------- |
| Runtime             | Deno ≥ 2.9 with `deno desktop`                                                                          |
| Backend             | OS webview (WebView2 on Windows, WebKit on macOS) — small binaries, cross-compile from one machine      |
| Language            | TypeScript for UI and logic                                                                             |
| Communication       | In-process bindings (`win.bind()`); `Deno.serve()` only serves the shell. All logic testable without UI |
| CV data model       | JSON Resume (`schema.json`)                                                                             |
| Question data model | Own schema in `cv-vragen.json`, with stable `qid`s per question                                         |

The bindings transport JSON. Binary data (photos and PDFs) therefore travels as
`{ __bytes: base64 }`; both transports (bindings and REST) use the same form.
See `src/transport/encoding.ts` and `src/transport/bridge.ts`.

### 3.2 Wizard (client side)

Ordinary web UI: large buttons, step by step, always back. Pick lists for skills
and certificates; photo via file picker. Accessibility (keyboard, contrast,
scalable text) is built into the v1 build.

### 3.3 Draft storage and end of session

RAM-only (everything gone when the window closes) is too fragile for the target
group: an accidentally closed window costs all typed work and frustrates on
first use. Therefore:

1. **Autosave:** the full session state is written away on every step as one
   draft file in the **app data folder**
   (`~/Library/Application Support/CV-maker/.concept.json` on macOS,
   `%APPDATA%\CV-maker\.concept.json` on Windows). Deliberately not in the
   export folder: the draft contains personal data and the export folder is the
   folder that staff share and clean up.
2. **Recovery on restart:** if the draft file exists at startup, the app asks:
   _"Vorige sessie hervatten of wissen?"_. There is no accidental throwaway
   work; deliberate erasing is always possible.
3. **Explicit finishing:** the closing screen of the wizard offers _"Opslaan als
   PDF en gegevens wissen"_ and _"Later verder"_. "Later verder" preserves the
   draft file; finishing erases it — the data only disappears when the session
   is consciously finished.
4. **Confirmation on closing:** if the user closes the window, a confirmation
   screen appears for erasing the data. Without confirmation the draft file
   remains, so that an accidentally closed window costs no work.
5. **Safety net:** the draft lies in the app data folder and is removed by the
   app itself on finishing and on a confirmed close. The 24-hour timer (v2)
   covers crashes and forced quits. The export folder with PDFs already falls
   under the existing clean-up checklist.

No database, no multiple sessions, no version history: exactly one draft file,
overwritten on every step.

**Changed questions.** Questions have a stable `qid`. When a new questions file
is loaded, the app reuses the answers that match on `qid`; new questions stay
empty and answers without a corresponding question remain preserved (not
silently erased).

**Later extension (not in the PoC).** A time slot of at most 24 hours that
automatically closes the application and removes the data, as a privacy safety
net for shared computers.

Sections not filled in are skipped during rendering (edge-case principle); gaps
are discussed by the interviewer — no code is needed for that.

### 3.4 Question editor (management side)

One separate screen in the app with which the questions are composed. Manually
editing JSON is too error-prone — especially with radio options and date series.
The editor offers:

| Question type         | Support                                                                     |
| --------------------- | --------------------------------------------------------------------------- |
| Short/long text       | input field with label                                                      |
| Single choice (radio) | add/remove option list                                                      |
| Pick list             | like radio, multiple answers                                                |
| Period "van–tot"      | two date fields + checkbox _"heden"_ → sets `tot = heden` in the data model |
| Order                 | drag to reorder steps                                                       |

The screen is the only place where questions are managed; manually editing JSON
is not needed. The editor writes `cv-vragen.json` in the per-user app data
folder (the default set is baked into the build and remains read-only; the
editor works on the overwritable copy). When writing, the JSON is validated
first.

**Import/export.** The question editor can export the questions file to a
separate, transferable file and import it again in another version of the app.
This way you transfer new questions between builds without recompiling the app.
On import, existing answers are reused by `qid` (see §3.3). In time this import
file can also be supplied via a network update; in the PoC it remains a local
file.

```ts
type Periode = { van: string; tot: string | "heden" };
```

### 3.5 Export

**v1: PDF only**, generated directly in the backend with `pdf-lib`, written to
the fixed export folder (default `Documenten\CV-exports`; macOS
`~/Documents/CV-exports`). The CV that is written follows `schema.json` (JSON
Resume); the PDF is rendered from that model. The template is
`docs/voorbeeld-sjabloon-cv.jpg`: dark header band with name and job title,
round photo top left, and two columns — left contact, skills, languages (with
level dots) and certificates; right profile, work experience and education. **No
references** in the template. The DOCX variant with multi-column layout costs
more work and is deliberately in a later version (v2), on the same data model.
File name: `CV - <naam> - <yyyy-mm-dd HHmm>.pdf`; an existing file is never
silently overwritten. Photos are embedded as JPEG/PNG and cleaned up on
finishing/erasing.

### 3.6 Preview before export

Before the export the wizard shows a **real PDF preview**. The backend generates
the PDF with the same `pdf-lib` code as the export and returns the bytes via a
binding; the webview shows them in an `<iframe>`/`<embed>` with a blob URL. If
the webview's built-in PDF viewer does not work, `pdfjs-dist` (canvas rendering)
is the fallback. The preview is read-only; adjustments happen in the wizard.

The client only adjusts **content** (shortening text, removing items, switching
off a section), not the formatting. Multiple pages are always allowed; the
preview shows whether it fits on one page and warns on overflow. One page is
ideal, but that is a goal, not a hard requirement.

### 3.7 Tests

`deno test` covers the pure logic: the JSON Resume mapping, the validator, the
atomic write/read of the draft and the reuse of answers by `qid`. The UI and the
visual PDF quality are assessed manually. No extra test dependency; `deno test`
is built in.

---

## 4. Security and data flows

- Network: none in the PoC; the internal server only binds on 127.0.0.1 and is
  not externally reachable. (A later network update of questions is the only
  foreseen exception.)
- File system: the build gets `--allow-read --allow-write --allow-env` (as a CLI
  flag on the `deno desktop` command; `deno.json` has no permission field).
  Deliberately broader than one folder: `deno desktop` bakes permissions in when
  compiling and has no runtime permission prompt, while the home folder differs
  per machine. `--allow-env` is needed to determine the app data folder
  (`HOME`/`APPDATA`). Reading/writing happens exclusively in the app data folder
  and the export folder.
- Data: nothing leaves the machine; no analytics or telemetry.
- Residual data on shared computers is controlled by: automatic erasing on
  finishing (§3.3), erasing on confirmed closing, and the existing clean-up
  checklist for the export folder. The 24-hour timer (v2) is the safety net for
  crashes.
- Permission/consent: **not in the pilot**; to be included in the first
  production version, text then to be confirmed with the privacy officer.

---

## 5. Distribution

For the pilot no installer or signing is needed. The app is made available as a
**downloadable file** (for example a shared folder or download page); whoever
fetches the file can run it directly on Windows or macOS. There is a separate
build per operating system; both can be cross-compiled from one build machine.

For a possible demo on third-party Macs, notarisation with an Apple Developer ID
is needed after all — only arrange it if that scenario occurs.

---

## 6. Scope

**In the pilot (PoC):** demonstrate wizard design and ease of use · one
two-column CV template · PDF export · draft storage with resume/erase · question
editor with import/export · confirmation on closing · downloadable distribution.

**Deliberately deferred:**

| Item                                            | When                                                                                  |
| ----------------------------------------------- | ------------------------------------------------------------------------------------- |
| DOCX export                                     | v2 — after the PDF flow proves itself                                                 |
| Consent checkbox                                | first production version                                                              |
| 24-hour privacy timer (auto-close + erase data) | v2                                                                                    |
| Fully automatic clean-up of exports             | v2                                                                                    |
| Network update of questions                     | v2 — design as one distribution mechanism (auto-update does not yet exist on Windows) |
| Multilingual questions, extra templates         | v2, only if the core flow is proven in the pilot                                      |

---

## 7. Risks

| Risk                                          | Mitigation                                                                                                                                                                                                                    |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `deno desktop` is a young toolchain           | Spike week beforehand: prove build, export, draft storage and running on both OSes. Browser variant is a fallback without rewriting the UI                                                                                    |
| Baked-in permissions and per-machine paths    | Deliberately `--allow-read --allow-write --allow-env`; only use app data folder and export folder                                                                                                                             |
| Draft file remains after crash or forced quit | Recovery question on restart (§3.3); confirmation on normal closing; 24-hour timer as later mitigation. The draft is in the app data folder and thus does not fall under the existing clean-up checklist of the export folder |
| Two-column PDF layout costs rendering work    | Prototype this first; pdf-lib gives full positional control                                                                                                                                                                   |
| Demo on third-party Macs                      | Only arrange notarisation if this scenario occurs                                                                                                                                                                             |
