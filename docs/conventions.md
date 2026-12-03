# Code conventions

These rules apply to all code in this project. They are not optional: three of
them are checked automatically by `tests/conventions_test.ts`; the rest are in
the review checklist at the bottom.

## 1. Small functions with clear names

A function does one thing and is named after what it does. As a result, the
parent function reads like a story: `renderPdf` retrieves the photo, sets up the
page and draws the columns.

```ts
// Correct: every step has a name.
function drawPageChrome(ctx: Ctx, style: HeaderStyle): void {
  drawSidebarBackground(ctx.page, bandHeight);
  drawBand(ctx.page, bandHeight);
  drawHeaderPhoto(ctx);
}

// Wrong: everything crammed into one function.
function drawPage(ctx: Ctx): void {
  /* thirty lines mixing shapes, text and photo placement */
}
```

Rules of thumb: at most ~20 lines, at most 3 parameters, preferably a guard
(`if (!x) return`) rather than a deep `if` ladder. Booleans are named as a
question (`isFilled`, `hasContent`).

## 2. One responsibility per file

Filenames say what they contain. `src/pdf/header.ts` draws the band, and nothing
else. `src/store/photos.ts` stores photos, and nothing else. If a function does
not fit the filename, it belongs in another file.

## 3. All standalone types in `src/types/`

`type` and `interface` definitions never appear inline in a `.ts` file. They
live per domain in `src/types/`, and everything else imports them.

```ts
// Wrong, in src/pdf/header.ts:
interface BandOptions {
  height: number;
  color: RGB;
}

// Correct, in src/types/pdf.ts:
export interface BandOptions {
  height: number;
  color: RGB;
}
```

One source of truth: a union that follows from constants is **derived** in
`src/types/` rather than copied out.

```ts
// src/types/questions.ts
import type { QUESTION_TYPE } from "../constants/questions.ts";
export type QuestionType = (typeof QUESTION_TYPE)[keyof typeof QUESTION_TYPE];
```

This rule is checked: `findMisplacedTypes()` in `tests/source-scan.ts` scans all
`.ts` and `.tsx` files outside `src/types/`.

## 4. Strings you compare against belong in `src/constants/`

Every string that is compared in more than one place is a constant. That applies
to question types, screen names, answer values, MIME types and environment
variables. Loose literals in a comparison are forbidden.

```ts
// Wrong:
if (question.type === "group") { ... }

// Correct:
import { isGroup } from "./question-type.ts";
if (isGroup(question.type)) { ... }
```

The division:

| File                           | What it contains                                  |
| ------------------------------ | ------------------------------------------------- |
| `src/constants/questions.ts`   | question types, transforms, export envelope name  |
| `src/constants/answers.ts`     | `Ja`, `Nee`, `heden`                              |
| `src/constants/media.ts`       | `image/jpeg`, `image/png`, 5 MB, extensions       |
| `src/constants/screens.ts`     | `loading`, `wizard`, `resume`, `done`, `shutdown` |
| `src/constants/bindings.ts`    | names of the bindings (e.g. `closeApp`)           |
| `src/constants/environment.ts` | environment variables, `/api`, `POST`             |
| `src/constants/menu.ts`        | page paths and menu ids                           |
| `src/constants/pdf.ts`         | `full` and `slim` (the band variants)             |
| `src/constants/qids.ts`        | qids used by the code itself                      |
| `src/constants/schema.ts`      | `SCHEMA_VERSION` of question file and draft       |
| `src/constants/transport.ts`   | `BYTES_KEY` (`__bytes`)                           |
| `src/constants/ui.ts`          | `PREVIEW_TITLE`, `TOAST_KIND`                     |

A few values also apply to the webview. These do **not** live in a second file:
`src/ui-constants.ts` builds the contents of `/constants.js` from
`src/constants/`, and the server serves that on request. The webview therefore
gets the same source as the Deno code. `tests/conventions_test.ts` executes the
served script and compares the result with `src/constants/`.

### Type checks become predicates

Never compare a question type directly — not even with a constant. Use a named
predicate, even if it occurs only once: `isPicklist(question.type)` reads as a
question, `question.type === QUESTION_TYPE.picklist` as an implementation.

```ts
// Wrong
if (question.type === QUESTION_TYPE.picklist) { ... }

// Correct
if (isPicklist(question.type)) { ... }
```

The same applies to every other classification: `isPresent(endDate)`,
`isYes(driversLicense)`, `isFullHeader(style)`, `isDoneScreen(state.screen)`,
`isPng(mime)`. One name that asks the question, even if it occurs only once.

The question-type predicates are in `src/question-type.ts`. The webview has the
same names in `src/ui/question-type.js`, fed by `globalThis.cvConstants`.
`tests/conventions_test.ts` checks that both sides have the same `isX` functions
and produce the same result. Adding a question type? Put the predicate in both
files.

### Empty checks become predicates

Never ask "is this empty" with `.length` or truthiness — use `isEmpty`,
`hasContent` or `isPresent` from `src/guards.ts`. The webview exposes the same
names on `globalThis.cvHelpers`.

```ts
// Wrong
if (items.length === 0) return;
question.options = lines.filter(Boolean);

// Correct
if (isEmpty(items)) return;
question.options = lines.filter(hasContent);
```

`isEmpty` and `hasContent` look at content (strings are trimmed); `isPresent`
looks only at presence (`undefined`/`null`) — the latter is also a type guard.
The scanner (`tests/source-scan.ts`) fails bare emptiness checks; only
`hasContent` itself may contain the primitive (`ALLOWED_EMPTY_CHECKS`). Does
none of the three fit? Then create a new named helper and put it on the list, as
with `ALLOWED_LITERALS`.

### Adding a new constant

1. Put the value in the appropriate file under `src/constants/`.
2. Use it in the Deno code through a normal import.
3. Does the webview use it too? Add it to `browserConstants()` in
   `src/ui-constants.ts`. Nothing more is needed: the server generates the
   script.
4. Run `deno task test`; the check immediately tells you whether the served
   script is still correct.

### Exceptions are reusable functions

Sometimes a literal is not a data value but a fact of the language:
`typeof x === "string"` or `Deno.build.os === "windows"`. Such a literal may
remain, but only in a **named helper function** that the rest of the code
reuses. The function is the exception, not a standalone line of code.

```ts
// src/platform.ts — the only place with OS strings.
export function isWindows(): boolean {
  return Deno.build.os === "windows";
}
```

The rest of the code never compares with `"windows"` again; it calls
`isWindows()`. That is the whole point: one name, one place, reused everywhere.

The scanner keeps a short list for this purpose (`ALLOWED_LITERALS` in
`tests/source-scan.ts`):

```ts
const ALLOWED_LITERALS: Record<string, string[]> = {
  "src/platform.ts": ["isWindows", "isMacOs"],
};
```

Need a new exception? First add a helper with a clear name to `src/platform.ts`
(or another file with one responsibility), put it on the list, and use it
everywhere. A literal outside such a function fails the test, even in the same
file.

`typeof` checks are not an exception: they compare against a fact of the
language that the language itself already knows, and the scanner skips them.

## 5. Reuse comes before new code

Before writing something inline, first check whether a helper already exists.
The fixed locations:

| Helper              | What for                                         |
| ------------------- | ------------------------------------------------ |
| `src/guards.ts`     | `isRecord`, `hasContent`, `isEmpty`, `isPresent` |
| `src/platform.ts`   | `isWindows`, `isMacOs`, `pathSeparator`          |
| `src/media.ts`      | `extensionForMime`, `mimeForFile`                |
| `src/ui/helpers.js` | `isEmpty`, `slug`, `toDateInputValue`            |
| `src/ui/dom.js`     | `h`, `svg`, `toast`                              |

If the same logic appears twice in the file, it becomes a named function. If it
appears in two files, it moves to a shared location.

## 6. The UI remains in four layers

`helpers.js` (pure, no DOM), `fields/` (input fields, one file per field kind),
`app/` (wizard, one file per screen) and `editor.js` + `beheer.js` (question
management). The wizard talks to Deno through `bindings` and uses `POST /api`
only in browser development. The server combines `fields/` into `/fields.js` and
`app/` into `/app.js`; that way, each screen keeps its own file without extra
`<script>` tags.

## 7. No comments in the code

A comment is a signal that the code is not clear enough. If you feel the urge to
explain something, create a small function with a clear name. The function name
says what happens; the code beneath it does not need to repeat that.

```ts
// Wrong: a comment line that should have been a function.
// Only allow digits; pasted input is cleaned up.
const value = input.value.replace(/\D/g, "").slice(0, 4);

// Correct: the name says it.
const value = onlyDigits(input.value, YEAR_LENGTH);
```

Comments that merely describe a file or directory may be removed: the filename
and directory structure do that work. `tests/conventions_test.ts` scans `src/`,
`scripts/`, `main.ts` and the Vite build config for comment lines; a violation
fails the test with the file and line number.

## 8. One level of abstraction per function

A function states _what_ happens; _how_ that works gets its own name. That also
applies within a loop. How you step through the items (index arithmetic, walking
in pairs), how you resolve one item (guards, lookups, decoding) and how you
collect the results are three separate concepts. Mixed together, they hide one
another; given their own names, the collecting function becomes pure
composition.

```ts
// Wrong: mechanics, resolution and collection mixed together.
for (let index = 0; index < entries.size(); index += 2) {
  const name = entryName(entries, index);
  if (!isPresent(name)) continue;
  const spec = fileSpecForEntry(doc, entries, index + 1);
  if (!isPresent(spec)) continue;
  const stream = fileSpecStream(doc, spec);
  if (isPresent(stream)) attachments.set(name, decodeStream(stream));
}

// Correct: every concept has a name; the composition is the whole story.
function embeddedAttachments(doc: PDFDocument): Map<string, Uint8Array> {
  const entries = embeddedEntries(doc);
  if (!isPresent(entries)) return new Map();
  const pairs = nameIndices(entries)
    .map((index) => attachmentPairAt(doc, entries, index))
    .filter(isPresent);
  return new Map(pairs);
}
```

The `+2` step and the `index + 1` shift from name to filespec were the least
informative lines of the loop; now they are named concepts (`nameIndices`,
`streamForEntry`) that a reader only needs to open if they want to know the
mechanics. `.filter(isPresent)` is also a type narrowing: after the filter, the
tuples are guaranteed to be present and `new Map(pairs)` typechecks without
casts.

## 9. Do not repeat ceremony and knowledge

### Validations are predicates plus `assert`

Repeated `throw new Error(...)` is ceremony, not intention. The machinery lives
once in `assert` (`src/guards.ts`); what remains is a series of requirements,
each expressed in a single line. Thanks to `asserts condition`, the type
narrowing of predicates simply keeps working after the call.

```ts
// Wrong: the ceremony is longer than the intention.
if (!isRecord(parsed)) {
  throw new Error("De cv-gegevens in deze pdf zijn beschadigd.");
}
if (parsed.kind !== CV_EXPORT_KIND) {
  throw new Error("Deze pdf is niet door CV-Maker gemaakt.");
}

// Correct: every line is one requirement with its consequence.
assert(isRecord(parsed), DAMAGED_DATA_MESSAGE);
assert(isCvExportKind(parsed), "Deze pdf is niet door CV-Maker gemaakt.");
assert(
  isCurrentSchemaVersion(parsed),
  "Deze cv-pdf is gemaakt met een andere versie van CV-Maker.",
);
```

Exception: a `catch` that translates an error from an external library into a
Dutch message is real control flow, not ceremony — the explicit `throw` remains
there.

### Test membership with `includes`

`x === a || x === b` rewrites knowledge as logic: every new candidate means
changing the expression. Membership is not logic but data. Put the candidates in
an array and derive that array from the source that already knows the answer.

```ts
// Wrong: two branches duplicating what PHOTO_MIME_TYPES already knows.
return name === photoAttachmentName(MIME_JPEG) ||
  name === photoAttachmentName(MIME_PNG);

// Correct: derived from the source; a new photo type follows automatically.
const PHOTO_ATTACHMENT_NAMES = PHOTO_MIME_TYPES.map(photoAttachmentName);
return PHOTO_ATTACHMENT_NAMES.includes(name);
```

### Derive, do not duplicate

Knowledge written out in two forms diverges. One form is the source; every other
form is derived from it. That applies to lists and types alike: a union that
copies the keys of a constants object is a manual copy.

The test: if the source gains a value, every consumer follows without being
edited. If something anywhere has to be updated by hand, it was a copy.

### Lookup keys are constants

Strings that you do not compare yourself but pass to a library —
`PDFName.of("Names")`, object names from the PDF specification — are just as
magical as comparison strings. They belong in `src/constants/` (for example
`PDF_KEY` in `src/constants/pdf.ts`), so that the specification knowledge is in
one place instead of spread across calls.

## How we keep doing this

| Moment       | What you do                                               |
| ------------ | --------------------------------------------------------- |
| New code     | Go through rules 1–9 before your commit.                  |
| New constant | Follow the steps in §4.                                   |
| Review       | `deno task verify` must be green.                         |
| In doubt     | `deno task verify` says which rule and which line number. |

`deno task verify` runs `deno fmt --check`, `deno lint`, `deno task check` and
`deno task test`. The convention check is in the test task, so a violation
produces a failing test with the file, line number and the rule itself. The
scanner has its own tests: a synthetic violation must always be found, otherwise
nobody notices that the guard is broken.

The scanner covers `src/`, `scripts/`, `main.ts` and
`web-probe/vite-probe.config.js`, including the `.tsx` wizard files. `tests/` is
deliberately exempted: a literal may appear in tests to pin down behaviour. The
UI files in `src/ui/` are scanned. `tests/boundary-scan_test.ts` separately
guards the application/PDF import boundaries described in
[architecture.md](architecture.md).
