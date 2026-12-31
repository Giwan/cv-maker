# Data model - CV-maker

_This document describes the data contracts as the code uses them: the questions
file, the draft and the mapping to JSON Resume. Where files live and how the
layers work together: [architecture.md](architecture.md). Design decisions: §10.
Browser storage and runtime contracts: [pwa-contracts.md](pwa-contracts.md) and
[privacy-and-storage.md](privacy-and-storage.md)._

## 1. Purpose and starting points 🎯

Three kinds of data, three contracts:

1. **Question definitions** - what is asked (management side).
2. **Session state** - what the client has entered (autosave).
3. **The CV** - the end product, according to
   [JSON Resume](https://jsonresume.org) (`schema.json`).

Starting points:

- **Answers are stored by `qid` within their question scope**, not as JSON
  Resume. Top-level qids identify one question; group child qids are nested per
  entry, so input survives a new questions file.
- **One source of truth per datum.** The question definition determines label,
  type and CV place; session state contains only answers.
- **No server database.** Desktop uses JSON files; opted-in browser drafts use
  IndexedDB records on the same device.
- **Everything local.** No application network API, no external assets.

## 2. Files and their roles 🗂️

| File                                  | Role                              | Location                                          | Lifetime                          |
| ------------------------------------- | --------------------------------- | ------------------------------------------------- | --------------------------------- |
| `cv-vragen.json`                      | Question definitions (management) | app data folder; default set baked into the build | Stays until the editor changes it |
| `.concept.json`                       | Desktop session state (answers)   | app data folder                                   | Until finishing or erasing        |
| `cv-maker-storage`                    | Browser remembered drafts/photos  | IndexedDB, only after explicit opt-in             | Until withdrawal or clearing      |
| `CV - <naam> - <yyyy-mm-dd HHmm>.pdf` | End product                       | consciously chosen save location                  | Stays outside app control         |

- **App data folder** (per user): `~/Library/Application Support/CV-maker/`
  (macOS), `%APPDATA%\CV-maker\` (Windows).
- **CV export destination:** consciously chosen in the native save dialog on
  desktop, defaulting to OS Downloads; in the browser the save picker or browser
  download location applies.
- **Question-file export folder:** `~/Documents/CV-exports/` (macOS and
  Windows).
- `CV_MAKER_DATA_DIR` and `CV_MAKER_EXPORT_DIR` override the app-data and
  question-export paths.

## 3. `cv-vragen.json` - question definitions 📋

The format is the `QuestionSet` from `src/types/questions.ts`; the default set
in `src/questions.ts` is the example of a valid set.

### 3.1 Form

| Field           | Type              | Required | Meaning                                                 |
| --------------- | ----------------- | -------- | ------------------------------------------------------- |
| `schemaVersion` | number            | yes      | Version of the file format. Currently `1`.              |
| `id`            | string            | yes      | Stable id of the question set.                          |
| `version`       | number            | yes      | Content version; increment on every save in the editor. |
| `title`         | `LocalisedText`   | yes      | Name of the set (for import/export).                    |
| `locale`        | string            | yes      | Canonical language of the set content.                  |
| `locales`       | string[]          | no       | Languages declared by the localised text maps.          |
| `updatedAt`     | string (ISO 8601) | yes      | Time of the last change.                                |
| `steps`         | array             | yes      | Ordered steps; see §3.2.                                |

### 3.2 Step

| Field       | Type            | Required | Meaning                               |
| ----------- | --------------- | -------- | ------------------------------------- |
| `id`        | string          | yes      | Stable step id (for `ui.lastStepId`). |
| `title`     | `LocalisedText` | yes      | Heading above the step.               |
| `intro`     | `LocalisedText` | no       | Short explanation.                    |
| `questions` | array           | yes      | Questions in this step; see §3.3.     |

### 3.3 Question

Shared fields:

| Field         | Type              | Required | Meaning                                                                                                    |
| ------------- | ----------------- | -------- | ---------------------------------------------------------------------------------------------------------- |
| `qid`         | string            | yes      | Stable key. Never reuse for another question.                                                              |
| `type`        | string            | yes      | `text`, `textarea`, `radio`, `select`, `year`, `date`, `picklist`, `period`, `photo`, `rating` or `group`. |
| `label`       | `LocalisedText`   | yes      | The question text.                                                                                         |
| `help`        | `LocalisedText`   | no       | Help text under the question.                                                                              |
| `placeholder` | `LocalisedText`   | no       | Placeholder in the input field.                                                                            |
| `example`     | `LocalisedText`   | no       | With `textarea`: a good example answer shown below the input.                                              |
| `required`    | boolean           | no       | Question is required (default `false`).                                                                    |
| `map`         | string            | yes*     | Path in JSON Resume; see §5. *Required for non-groups.                                                     |
| `options`     | `LocalisedText[]` | per type | Option text for `radio`, `select`, `picklist` and `rating`.                                                |
| `allowCustom` | boolean           | no       | With `picklist`: the client may add their own options.                                                     |
| `min` / `max` | number            | no       | With `year`: range; with `group` and `picklist`: number of items.                                          |
| `inputMode`   | string            | no       | With `text`: `text`, `tel`, `email` or `url`.                                                              |
| `maxLength`   | number            | no       | With `text` and `textarea`.                                                                                |
| `rows`        | number            | no       | With `textarea`: height in lines.                                                                          |
| `transform`   | string            | no       | With `textarea`: `lines` (lines → string array) or `skills` (lines → `{name}` array); see §5.3.            |
| `accept`      | string[]          | no       | With `photo`: MIME types (`image/jpeg`, `image/png`).                                                      |
| `maxBytes`    | number            | no       | With `photo`: maximum file size (5 MB).                                                                    |
| `repeatable`  | boolean           | no       | With `group`: the client can add multiple items.                                                           |
| `addLabel`    | `LocalisedText`   | no       | With `group`: text of the add button.                                                                      |
| `columns`     | number            | no       | With `group`: number of grid columns for the child cards.                                                  |
| `variant`     | string            | no       | With `radio`: `switch` renders a yes/no question as one toggle.                                            |
| `rowGroup`    | string            | no       | Adjacent children with the same value render in one bordered row container.                                |
| `icon`        | string            | no       | Icon path overriding the type icon.                                                                        |
| `visibility`  | object            | no       | With group children: `dependsOn` + `hiddenWhen` hide the field while a sibling answer matches.             |
| `questions`   | array             | yes*     | With `group`: the child questions.                                                                         |

`LocalisedText` is either a plain string or an object keyed by locale, for
example `{ "nl-NL": "Naam", "en-GB": "Name" }`. The set's canonical `locale`
must have content; missing active-locale text falls back to that canonical text.
Options resolve to a canonical stored `value` plus an active-locale display
`label`, so a language switch never rewrites answers.

A `year` question is a text field in the UI with a digit mask (four digits,
range check on `min`/`max`). A `period` question shows two date pickers plus a
checkbox for an ongoing period. A `radio` question with `variant: "switch"`
shows one toggle: on stores the yes answer, off stores the no answer, so the
stored form stays the option value.

### 3.4 `qid` rules

- **Stable:** a `qid` belongs to one question and is never reused. Editor
  generated question and step identifiers use one above the highest numeric
  suffix rather than filling gaps left by removal.
- **Top level:** pattern `^[a-z0-9]+(\.[a-z0-9]+)*$` (e.g. `basics.name`).
- **Child of a group:** only the last segment (e.g. `position`), unique among
  siblings in that group. Independent groups and entries may reuse it because
  answers are nested per entry.
- **Moving** a question between steps: `qid` stays the same.
- **Removing** a question: the `qid` lapses; the answer stays preserved in the
  draft (no silent erasing).
- **Renaming** a label: `qid` stays the same.

### 3.5 Version control

- `schemaVersion` only changes on a format change older builds cannot read.
- `version` is incremented by the editor on every save.
- The draft preserves `{ id, version }` of the questions used (§4). On a
  deviating version the app reuses answers by `qid` (§7).

## 4. `.concept.json` - session state 💾

### 4.1 Form

```json
{
  "schemaVersion": 1,
  "questions": { "id": "nl-standaard", "version": 1 },
  "answers": {
    "basics.name": "Ada Lovelace",
    "basics.photo": { "file": "foto-2026-11-19.jpg", "mime": "image/jpeg" },
    "work": [
      {
        "position": "Software Engineer",
        "name": "Acme",
        "period": { "van": "2020-01-01", "tot": "heden" }
      }
    ]
  },
  "ui": { "lastStepId": "werk" },
  "meta": {
    "createdAt": "2026-11-19T10:00:00.000Z",
    "updatedAt": "2026-11-19T10:42:00.000Z",
    "appVersion": "0.2.0"
  }
}
```

| Field            | Meaning                                     |
| ---------------- | ------------------------------------------- |
| `schemaVersion`  | Version of the draft format. Currently `1`. |
| `questions`      | Reference to the question set used.         |
| `answers`        | Answers by `qid`; see §4.2.                 |
| `ui.lastStepId`  | Last opened step, for “hervatten”.          |
| `ui.templateId`  | Optional PDF template; see below.           |
| `ui.photoHidden` | Optional photo visibility; see below.       |
| `meta`           | Timestamps and app version.                 |

`ui.templateId` is optional and additive, so it needs no schema-version bump. A
missing or unknown id renders as `classic`, which keeps older drafts and drafts
from newer app versions usable. It stays out of the JSON Resume export. The
variants are listed in [design.md](design.md) §8.

`ui.photoHidden` is an optional additive boolean, so it also needs no schema
version bump. An absent or `false` value means visible. `true` keeps the
`basics.photo` answer and stored upload, but `renderConceptPdf` supplies no
photo to the renderer: the header image and `cv-foto.<ext>` attachment are both
omitted. Showing the photo removes the property. Validation rejects non-boolean
values. Import reconciliation applies only to this hidden state: when no photo
attachment exists, the unavailable `basics.photo` answer is cleared while
`ui.photoHidden` remains set. Other import behaviour is unchanged.

### 4.2 Answer forms

| Question type                                         | Stored form                                                             |
| ----------------------------------------------------- | ----------------------------------------------------------------------- |
| `text`, `textarea`, `radio`, `select`, `year`, `date` | `string`                                                                |
| `picklist`                                            | `string[]`                                                              |
| `rating`                                              | `string` (the option label; the level follows from the option order)    |
| `period`                                              | `{ "van": "YYYY-MM" \| "YYYY", "tot": "YYYY-MM" \| "YYYY" \| "heden" }` |
| `photo`                                               | `{ "file": "<file name>", "mime": "image/jpeg" }`                       |
| `group`                                               | `Array<Record<childQid, AnswerValue>>`                                  |

- Not filled in = `null` or omitted. An empty string counts as empty.
- `tot: "heden"` means “still ongoing”; building the CV omits `endDate` (JSON
  Resume: current position).
- Older drafts may hold full dates (`YYYY-MM-DD`); the wizard and the PDF both
  reduce them to month and year.
- Photo intake re-encodes the image to a JPEG of at most `MAX_PHOTO_DIMENSION`
  (512 px) on the longest side when browser imaging is available, so the stored
  photo and every exported PDF stay small; the picked file itself is not kept.
  Without imaging or decoding support the original bytes are stored. Canvas or
  JPEG encoding failures also fall back to the original bytes, because
  transcoding is an optimisation and must not block saving the photo.
- For a desktop photo the file itself is in the app data folder; the draft
  preserves only file name and MIME type. In the browser the bytes stay in
  memory or in the opted-in IndexedDB photo record.
- Photo reads prefer the stored answer MIME type. A recognised filename
  extension is only a fallback for older drafts; an unknown extension without
  metadata is ignored.
- Photo references are safe basenames, not paths. Separators and `.` or `..` are
  rejected at the path boundary and ignored when reading answer references, so
  an imported answer cannot escape the app data directory.

### 4.3 Autosave and recovery

- **Debounce:** 400 ms after the last change.
- **Save on step change:** an accepted step change flushes immediately.
- **Empty answers:** clearing the last answer after a persistent save writes the
  empty answer set; a fresh or never-saved empty draft remains unsaved.
- **Desktop:** write to `.concept.json.tmp`, then `rename` to `.concept.json`;
  the draft exists persistently by default.
- **Browser:** the same `ConceptFile` is held in memory by default. Only after
  explicit opt-in is it written inside a `StoredDraft` record in IndexedDB;
  photo bytes live in the sibling object store.
- **Recovery:** on desktop an existing draft with answers produces the resume
  card; in the browser only explicitly remembered drafts appear as metadata on
  the start screen.
- **Finishing:** “Afronden en gegevens wissen” removes the active stored draft
  and the photo after explicit confirmation.

## 5. Mapping to JSON Resume 🔗

`src/resume.ts` reads `answers` + `cv-vragen.json` and produces one JSON Resume
document; the PDF generator renders it. The mapping is generic: `map` is a path
in the resume (`basics.name` or, in a group, `position`); every filled-in answer
lands on its path.

### 5.1 Fixed fields in the default set

| `qid`                          | JSON Resume path                                             |
| ------------------------------ | ------------------------------------------------------------ |
| `basics.name`                  | `basics.name`                                                |
| `basics.label`                 | `basics.label`                                               |
| `basics.email`                 | `basics.email`                                               |
| `basics.phone`                 | `basics.phone`                                               |
| `basics.location.city`         | `basics.location.city`                                       |
| `basics.summary`               | `basics.summary`                                             |
| `basics.photo`                 | `basics.image` + `basics.custom.photoPath`                   |
| `basics.driversLicense`        | `basics.custom.driversLicense` (`Ja`/`Nee`)                  |
| `basics.driversLicenseDetails` | `basics.custom.driversLicenseDetails` (category and country) |

### 5.2 Groups in the default set

| Group          | JSON Resume      | Child mapping                                                                                                               |
| -------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `work`         | `work[]`         | `position` → `position`, `name` → `name`, `period` → `startDate`/`endDate`, `highlights` → `highlights` (lines via `lines`) |
| `education`    | `education[]`    | `institution` → `institution`, `studyType` → `studyType`, `diploma` → `custom.diploma`, `year` → `endDate`                  |
| `languages`    | `languages[]`    | `language` → `language`, `level` → `fluency` + `custom.level`                                                               |
| `certificates` | `certificates[]` | `name` → `name`, `issuer` → `issuer`, `date` → `date` (year)                                                                |

Skills is not a group but a `textarea` with `transform: "skills"`: every line
becomes a `{ name }` in `skills[]`.

### 5.3 Rules

- **Omit empty sections:** an array without entries lapses; an empty string
  lapses. Only filled-in information ends up in the CV (and PDF).
- **Period:** `van` → `startDate`, `tot` → `endDate`; `"heden"` omits `endDate`.
- **Rating:** `fluency` gets the option label (`Goed`); `custom.level` gets the
  position number (1-5) that the PDF draws as dots.
- **Transform:** `lines` splits a textarea into a string array, `skills` into
  `{name}` array. Without transform the value lands unchanged on `map`.
- **Photo:** desktop uses a `file://` URI to the stored file; the portable
  answer reference is `cv-photo:<file>`. In both runtimes a visible photo embeds
  its bytes rather than depending on the path. §4.1 owns the hidden case.
- **Driving licence:** `src/pdf/leftColumn.ts` prefers details whenever present.
  The legacy yes/no answer is only a fallback when details are absent.
- **`additionalProperties`:** the JSON Resume schema allows extra fields; own
  additions live under `custom` and are ignored by the PDF.

## 6. Default set ✅

Seven steps (`src/questions.ts`):

| Step                     | Questions (qid)                                                                                                                                                              |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Contactgegevens       | `basics.name` (required), `basics.label`, `basics.phone`, `basics.email`, `basics.location.city`, `basics.photo`, `basics.driversLicense`, `basics.driversLicenseDetails`    |
| 2. Profiel               | `basics.summary` (textarea, 6 rows, example)                                                                                                                                 |
| 3. Werkervaring          | group `work` (max 8): `position`, `name`, `period`, `highlights` (textarea, one line per point)                                                                              |
| 4. Opleiding             | group `education` (max 6, one column): `studyType`, `institution`, `diploma` (yes/no switch), `year`; diploma and year share a row group, year hides while diploma is no     |
| 5. Vaardigheden en talen | `skills` (free text, one per line); group `languages` (max 6): `language`, `level` (select)                                                                                  |
| 6. Certificaten          | group `certificates` (max 6, three columns): `name` spans the row, `issuer` and `date` (year) share one; see [design](design.md#group-instances) for icons, spans and labels |
| 7. Afronden              | no questions; review + export                                                                                                                                                |

Language levels are `Basis`, `Redelijk`, `Goed`, `Zeer goed`, `Moedertaal`; the
PDF shows five dots of which `custom.level` are filled.

Deliberately **not** in the default set: `profiles`, `projects`, `awards`,
`publications`, `volunteer`, `interests`, `references`. They can be added later
as questions; the data model already supports them.

## 7. Import and export of questions 📥

### 7.1 Export form

```json
{
  "kind": "cv-maker-questions",
  "schemaVersion": 1,
  "exportedAt": "2026-11-19T12:00:00.000Z",
  "source": { "app": "CV-maker", "appVersion": "0.2.0" },
  "questions": {
    "schemaVersion": 1,
    "id": "nl-standaard",
    "version": 2,
    "steps": []
  }
}
```

- **Export:** write to the export folder as `<base> - <yyyy-mm-dd HHmm>.json`
  via `uniquePath`; never overwrites. `<base>` comes from the active UI
  dictionary (`cv-vragen` in Dutch, `cv-questions` in English).
- **Import:** file picker in the desktop question editor
  (`<input type="file">`), content via a binding to the backend. A bare
  `QuestionSet` without envelope is also accepted. The browser release
  deliberately has no question-file bindings.

### 7.2 Reuse on import

1. Validate the envelope and the question definitions.
2. Show a summary: new / changed / removed (by `qid`, with group `qid` as path
   for children). Comparison uses stable key ordering, so rebuilding a
   `LocalisedText` map in a different key order is not a content change.
3. After confirmation: write `cv-vragen.json` and increment `version`.
4. **Answers:** match on `qid`. Existing `qid` → answer stays. New `qid` →
   empty. Disappeared `qid` → answer stays preserved in the draft but does not
   appear in the wizard or the CV.
5. **Groups:** match on the group `qid`; within it on child `qid`. A changed
   child `qid` counts as a new question.

## 8. The CV export envelope 📄

An exported CV PDF carries the draft and, when visible, the photo as embedded
attachments, so it can be reopened for editing:

- `cv-data.json` - always present: the draft in a `CvExport` envelope (`kind`
  `cv-maker/cv`, `schemaVersion`, `source`), following the `QuestionExport`
  pattern of §7.1.
- `cv-foto.<ext>` - present only for a visible photo: the raw bytes, more
  efficient than base64 in JSON. §4.1 owns the hidden case.

`src/pdf/data.ts` writes them with `doc.attach()`; reading traverses the
`Names`/`EmbeddedFiles` tree of the PDF catalogue because pdf-lib has no public
API for it. Only the flat name array that pdf-lib writes is supported; a
deviating `kind` or `schemaVersion`, a missing or damaged attachment and
oversized input each reject with their own coded error, resolved to dictionary
text at the UI boundary. On import the question-set reference inside the
envelope is classified first (matching / older version / unknown) before any
adoption; the `qid` matching rules of §7.2 apply to the retained answers.

## 9. Validation 🧪

`src/validate.ts` validates when saving in the editor, on import and when
reading the questions file and draft.

- **Required fields:** `schemaVersion`, `id`, `version`, `steps`; per step `id`,
  `title`, `questions`; per question `qid`, `type`, `label`; `map` for
  non-groups.
- **Concept shape:** `schemaVersion`, `questions` with a non-empty `id` and
  integer `version`, record `answers`, non-empty `ui.lastStepId`, an optional
  non-empty `ui.templateId`, an optional boolean `ui.photoHidden`, and non-empty
  `meta.createdAt`, `meta.updatedAt` and `meta.appVersion`. PDF import validates
  this shape before adoption and reports `pdf-damaged-data` without mutating the
  active draft.
- **Uniqueness:** `qid` unique within the set (top level) or within the group.
- **Known types:** unknown `type` = error.
- **Options:** `radio`, `select`, `picklist` and `rating` have at least one
  option.
- **Groups:** at least one child question.
- **Error handling:** no silent repair. The error reports the path (e.g.
  `steps[2].questions[1].options`) and nothing is written away. An invalid saved
  questions file falls back to the default set on loading.

## 10. Decisions ✅

_The design decisions of the pilot. The Roadmap points here._

| #   | Decision                                                                                                                                |
| --- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Interaction model: hybrid - one step per screen, multiple cards per step, scrolling within the step.                                    |
| Q2  | Desktop draft in the app data folder; PDF in a consciously chosen save location.                                                        |
| Q3  | PDF template according to `docs/voorbeeld-aletta-jacobs-cv-nl.jpeg`; only languages get level dots; certificates instead of references. |
| Q4  | Icons as inline SVG; self-hosted Inter/Plus Jakarta Sans woff2 under `src/ui/fonts/` (no external font request).                        |
| Q5  | Desktop copies the photo to the app data folder; browser photos stay in memory or opted-in IndexedDB; both are cleared.                 |
| Q6  | In-app closing screen; native `confirm()` as fallback.                                                                                  |
| Q7  | Question editor via menu item + route `/beheer`.                                                                                        |
| Q8  | Default set as §6; skills as free text (one per line), no pick list.                                                                    |
| Q8b | Preview is a real PDF; only adjust content; multiple pages allowed, ideally one.                                                        |
| Q9  | `deno test` for the pure logic; UI manually.                                                                                            |
| Q10 | Flat JSON in the app data folder; erase on finishing and confirmed closing; 24-hour timer in v2.                                        |
| Q11 | Test machines by the client; build + test script per OS; CI as build check.                                                             |
