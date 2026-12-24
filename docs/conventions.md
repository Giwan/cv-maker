# Code conventions

These rules apply to all code in this project. Several are checked automatically
by `tests/conventions_test.ts`; the rest are in the review checklist at the
bottom.

## 1. Small functions with clear names 🧠

A function does one thing and is named after what it does. The parent function
then reads like a story: `drawPageChrome` draws the background, the photo and
the header text, and returns where the content starts.

```ts
// Correct: every step has a name, and drawing happens in one place.
export function drawPageChrome(ctx: Ctx, style: HeaderStyle): number {
  drawSpecs(ctx.page, ctx.fonts, backgroundSpecs(ctx, style));
  drawHeaderPhoto(ctx, style);
  drawSpecs(ctx.page, ctx.fonts, headerTextSpecs(ctx, style));
  return pageChromeContentTop(style, ctx.theme);
}

// Wrong: everything crammed into one function.
function drawPage(ctx: Ctx): void {
  /* thirty lines mixing shapes, text and photo placement */
}
```

### Decide, then apply

Writing output is a side effect, just like reading the clock or a file. That
covers drawing, rendering, saving and sending.

- Pure functions decide what to produce and return it as plain data. Tests
  compare that data.
- One boundary module applies the data. A scanner check keeps the effect calls
  inside it.
- Values that vary come from configuration; fixed values get a name. A bare
  number is a missing name.
- A function that advances state returns the new value instead of mutating it
  out of sight of its caller.

Example: in `src/pdf/`, the `*-specs.ts` modules return draw specs, and
`draw.ts` is the only module that draws (`findPdfDrawCallViolations()`).

Rules of thumb: at most ~20 lines, at most 3 parameters, prefer a guard
(`if (!x) return`) over a deep `if` ladder. Booleans are named as a question
(`isFilled`, `hasContent`). Derived state is included: use `isGoingBackwards`,
never a bare `backwards`. The mechanics that answer the question (`event.key`,
`event.shiftKey`, `document.activeElement`) live inside the predicate; callers
see the question, not the inspection.

## 2. One responsibility per file 🗂️

Filenames say what they contain. `src/pdf/header-specs.ts` decides what the band
contains, and `src/pdf/header.ts` only puts those steps together.
`src/store/photos.ts` stores photos, and nothing else. If a function does not
fit the filename, it belongs in another file.

## 3. All standalone types in `src/types/` 📐

`type` and `interface` definitions never appear inline in a `.ts` file. They
live per domain in `src/types/`; everything else imports them. One source of
truth: a union that follows from constants is **derived** in `src/types/` rather
than copied out.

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

```ts
// src/types/questions.ts
import type { QUESTION_TYPE } from "../constants/questions.ts";
export type QuestionType = (typeof QUESTION_TYPE)[keyof typeof QUESTION_TYPE];
```

This rule is checked: `findMisplacedTypes()` in `tests/source-scan.ts` scans all
`.ts` and `.tsx` files outside `src/types/`.

## 4. Strings you compare against belong in `src/constants/` 🔤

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
| `src/constants/environment.ts` | environment variables and selftest facts          |
| `src/constants/menu.ts`        | page paths and menu ids                           |
| `src/constants/pdf.ts`         | `full` and `slim` (the band variants)             |
| `src/constants/qids.ts`        | qids used by the code itself                      |
| `src/constants/schema.ts`      | `SCHEMA_VERSION` of question file and draft       |
| `src/constants/transport.ts`   | `BYTES_KEY` (`__bytes`)                           |
| `src/constants/ui.ts`          | `PREVIEW_TITLE`, `TOAST_KIND`                     |
| `src/constants/icons.ts`       | SVG icon paths shared by the Preact UI            |

Browser and desktop TypeScript both import these values directly. There is no
generated globals script and no second browser copy, so the projection cannot
drift.

### Type checks become predicates

Never compare a question type directly - not even with a constant. Use a named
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

The question-type predicates are in `src/question-type.ts` and are shared by the
Deno code and the Preact UI through ordinary imports. Adding a question type?
Put the predicate there once and use it everywhere.

Primitive `typeof` checks follow the same rule. `isString`, `isRecord` and
friends live in `src/guards.ts`; write `isString(value)`, never
`typeof value === "string"`. The scanner fails a raw `typeof … "string"`
comparison outside `isString` itself.

### Empty checks become predicates

Never ask "is this empty" with `.length` or truthiness - use `isEmpty`,
`hasContent` or `isPresent` from `src/guards.ts`.

```ts
// Wrong
if (items.length === 0) return;
question.options = lines.filter(Boolean);

// Correct
if (isEmpty(items)) return;
question.options = lines.filter(hasContent);
```

`isEmpty` and `hasContent` look at content (strings are trimmed); `isPresent`
looks only at presence (`undefined`/`null`) - the latter is also a type guard.
The scanner (`tests/source-scan.ts`) fails bare emptiness checks; only
`hasContent` itself may contain the primitive (`ALLOWED_EMPTY_CHECKS`). Does
none of the three fit? Then create a new named helper and put it on the list, as
with `ALLOWED_LITERALS`.

### Presence fallbacks become helpers

Never write a bare fallback literal - use the `or*` helpers from
`src/guards.ts`:

| Helper                    | Replaces             |
| ------------------------- | -------------------- |
| `orEmpty(list)`           | `list ?? []`         |
| `orElse(value, fallback)` | `value ?? fallback`  |
| `orUndefined(value)`      | `value ?? undefined` |
| `orFalse(flag)`           | `flag ?? false`      |

`orElse` accepts a fallback of a different type, so
`orElse(params?.expected, "")` stays legal where `params.expected` is a number.
The scanner fails the bare forms outside `guards.ts` and `selftest.ts` (which
embeds JavaScript strings for the webview).

### Adding a new constant

1. Put the value in the appropriate file under `src/constants/`.
2. Import it where you use it.
3. Run `deno task verify`.

Constants files are organised by **topic**, not by first consumer. When the
value belongs to a reusable category rather than one feature, that category gets
its own file - even for the first constant. SVG icon paths live in
`src/constants/icons.ts`, never in `ui.ts`, `fields.ts` or a feature file,
because icons are shared assets whose collection grows over time. Ask "which
topic owns this value?", not "which file happens to use it first?". The scanner
fails `*_ICON_PATH` constants outside `icons.ts`; add new categories the same
way when one emerges.

### Exceptions are reusable functions

Sometimes a literal is not a data value but a fact of the language:
`Deno.build.os === "windows"`. Such a literal may remain, but only in a **named
helper function** that the rest of the code reuses. The function is the
exception, not a standalone line of code.

```ts
// src/platform.ts - the only place with OS strings.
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

### User-facing text is dictionary data

Text a person reads never lives inline in a component and never in
`src/constants/`. UI strings are `UiStrings` sections and PDF strings are
`PdfStrings`, declared once in `src/types/locale.ts` and filled per locale in
`src/locales/ui-<locale>.ts` and `src/locales/pdf-<locale>.ts`. Components read
them through `useStrings()` (`src/ui-preact/locale-context.ts`); non-UI code
receives them as parameters. Question-set text is `LocalisedText` resolved by
`src/application/resolve-questions.ts`, where option `value` is always the
canonical stored token and `label` the active-locale display.

The scanners treat dictionary files as data: `findRawStringComparisons` only
fails literals inside `===`/`!==` comparisons, and
`findRepeatedTechnicalLiterals` only scans `main.ts` and `scripts/*.ts`, so a
locale file may hold many string literals but must never grow a comparison. When
`scripts/i18n-scaffold.ts` adds repeated literals across scripts, give them one
owner in `src/constants/` first.

`typeof` checks are not an exception: they compare against a fact of the
language that the language itself already knows, and the scanner skips them.

### User-facing text stays readable

`deno task text:check` scores every user-facing string - UI, PDF and site
dictionaries plus question-set `LocalisedText` - against per-locale budgets in
`src/constants/readability.ts`: average sentence length, a Flesch (en-GB) or
Flesch-Douma (nl-NL) score floor, and the share of words outside the basic
vocabulary in `src/locales/basic-words-<locale>.ts`.
`src/locales/text-corpus.ts` collects the strings with their dictionary paths;
`src/readability.ts` holds the pure metrics; server-layer diagnostics under
`ui.server` are excluded. Strings under `minWords` are exempt. A corpus test
runs the same check in `deno task test`, so `verify` fails when copy drifts over
budget. The English vocabulary derives from the New General Service List 1.2
(Browne, Culligan and Phillips, CC BY-SA 4.0); the Dutch one from subtitle
frequency data.

## 5. Reuse comes before new code ♻️

Before writing something inline, first check whether a helper already exists.
The fixed locations:

| Helper                        | What for                                                                               |
| ----------------------------- | -------------------------------------------------------------------------------------- |
| `src/guards.ts`               | `isRecord`, `hasContent`, `isEmpty`, `isPresent`                                       |
| `src/guards.ts`               | `orEmpty`, `orElse`, `orUndefined`, `orFalse`                                          |
| `src/platform.ts`             | `isWindows`, `isMacOs`, `pathSeparator`                                                |
| `src/media.ts`                | `extensionForMime`, `mimeForFile`                                                      |
| `src/ui-preact/dom-events.ts` | `controlValue`, `controlChecked`, `withValue`, `preventDefaultThen`, `activateControl` |
| `src/ui-preact/dom-focus.ts`  | `focusIsOn`, `focusIsWithin`                                                           |

If the same logic appears twice in the file, it becomes a named function. If it
appears in two files, it moves to a shared location.

## 6. The UI remains layered 🧩

Review [component composition](../AGENTS.md#compose-small-ui-components) inside
private components as well as exported ones.

The production interface lives in `src/ui-preact/` as small typed Preact
components. Application state and use cases stay in `src/application/`, runtime
integration in `src/runtime/`, visual primitives in `src/ui-preact/primitives/`.
Desktop code talks to Deno through typed native bindings; browser code composes
the same application use cases locally. The retired global-script layering and
the development `POST /api` transport are gone.

Inside `src/ui-preact/` the responsibilities stay separated: `.tsx` files only
compose named components and read resolved props; module-level pure functions
own presentation decisions; `dom-events.ts` is the single owner of DOM event
adaptation (`currentTarget` appears nowhere else); `use-*` hooks own
cross-render interactions. A `.tsx` file may import only `preact` and project
modules - never `node:`, `jsr:`, `npm:` or other framework packages, and never
`src/env.ts`, `src/paths.ts`, `src/platform.ts`, `src/storage.ts` or
`src/ui.ts`. `tests/boundary-scan_test.ts` enforces both rules.

## 7. No comments in the code 🚫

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

## 8. One level of abstraction per function 🪜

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

## 9. Do not repeat ceremony and knowledge 🔁

### Validations are predicates plus `assert`

Repeated `throw new Error(...)` is ceremony, not intention. The machinery lives
once in `assert` (`src/guards.ts`); what remains is a series of requirements,
one line each. Thanks to `asserts condition`, predicate type narrowing keeps
working after the call.

```ts
// Wrong: the ceremony is longer than the intention.
if (!isRecord(parsed)) {
  throw new Error("De CV-gegevens in deze pdf zijn beschadigd.");
}
if (parsed.kind !== CV_EXPORT_KIND) {
  throw new Error("Deze pdf is niet door CV-Maker gemaakt.");
}

// Correct: every line is one requirement with its consequence.
assert(isRecord(parsed), DAMAGED_DATA_MESSAGE);
assert(isCvExportKind(parsed), "Deze pdf is niet door CV-Maker gemaakt.");
assert(
  isCurrentSchemaVersion(parsed),
  "Deze CV-pdf is gemaakt met een andere versie van CV-Maker.",
);
```

Exception: a `catch` that translates an error from an external library into a
Dutch message is real control flow, not ceremony - the explicit `throw` remains
there.

### Test membership with `includes`

`x === a || x === b` rewrites knowledge as logic: every new candidate means
changing the expression. Membership is data, not logic. Put the candidates in an
array derived from the source that already knows the answer.

Checking an object and then its method is not membership. When either can be
absent and no action is needed, use `element?.focus?.({ preventScroll: true })`.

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
is derived from it - for lists and types alike: a union copying the keys of a
constants object is a manual copy.

The test: if the source gains a value, every consumer follows without being
edited. If anything has to be updated by hand, it was a copy.

### CSS values are tokens

In `site/site.css` and `src/ui/app-styles.css`, colour literals live only in
`:root` custom properties. Rules and component-level custom properties consume
them with `var(...)`; a hard-coded hex, colour function or named colour outside
`:root` is a violation. `transparent` and `currentColor` remain control values
rather than palette choices. Stacking layers are tokens too: `z-index` takes a
`--z-*` custom property, never a numeric literal, so the layering order stays
readable in one place. Shared visual composites (site measure and gutter, pill
radius, target size, uppercase tracking, motion, border and focus rules) are
tokens for the same reason. Font sizes use semantic `rem` role tokens; pixel
font sizes are a violation. Media-query thresholds use `em`, because custom
properties do not apply inside media-query conditions.

Shared spacing lives in `site/design-tokens.css`: the numeric `--space-*` steps
sit on a 4 px base unit, and named fluid roles cover page gutters, hero
separation and panel padding. In spacing declarations (`margin`, `padding`,
`gap`, `row-gap`, `column-gap`, scroll-margin/padding and their logical
longhands), each component must be `0`, `auto`, a CSS-wide keyword or a defined
`var(--space-*)` token. Literal lengths, `calc()`/`clamp()` formulas and unknown
`--space-*` names are violations. `--space-*` custom properties outside
`site/design-tokens.css` may only compose other spacing tokens; literal lengths
belong in the token file. Narrow exceptions are named selectors in
`ALLOWED_SPACING_EXCEPTIONS`; the only current one is `.visually-hidden`.
`findHardcodedCssColours()`, `findLiteralZIndexes()` and
`findNonTokenSpacingValues()` scan the stylesheets in the conventions test;
`tests/public-site_test.ts` pins scalable typography, breakpoints and reduced
motion.

### Overlay surfaces stay opaque

Translucent surfaces such as `--panel-trace` read as a tint because the only
thing behind them is the flat desk colour. A `position: fixed` or `sticky`
element floats over arbitrary content instead, so its `background` must be
opaque. Deliberately translucent layers (`.drawer-scrim`, `.dialog-backdrop`)
are allow-listed in the scanner. `findTranslucentOverlayBackgrounds()` enforces
the rule on `src/ui/app-styles.css` and `site/site.css`: for every media context
it fails any overlay-positioned selector whose effective background is
translucent - a `:root` token with alpha, a literal alpha colour or
`transparent`.

### Lookup keys are constants

Strings passed to a library without being compared yourself
(`PDFName.of("Names")`, object names from the PDF specification) are just as
magical as comparison strings. They belong in `src/constants/` (for example
`PDF_KEY` in `src/constants/pdf.ts`), so specification knowledge sits in one
place instead of spread across calls.

### Technical literals have one owner

Use one constant for a DOM attribute across reads, writes and cleanup. Keep it
in the module if only that module uses it. Name the decision to change an
attribute in a predicate, even in a single loop guard.

Command-line flags, file names, DOM event names, ARIA roles and DOM classes are
also dependency knowledge. They live in constants such as `CLI_FLAG`,
`POWERSHELL_FLAG`, `DOM_EVENT`, `ARIA_ROLE`, `UI_CLASS`, `CONCEPT_FILE` and
`PAGES_PROJECT_BASE`. A DOM query derives its selector with `cssClassSelector`;
it never rewrites a class string that a component renders.

Repeated UI markup becomes a primitive rather than a copied class string:
`AppFrame`, `AppBody` and `AppMain` own the shell layout, `ErrorCard` owns error
markup, `Choices` owns choice-list markup, `FieldLabel` owns field-label markup
and `HiddenFileInput` owns visually hidden file inputs. If an element cannot be
shared as a component but another file depends on its class, share the class
through `UI_CLASS`.

Small pure helpers own repeated text and runtime mechanics:

| Helper                       | Owns                                                      |
| ---------------------------- | --------------------------------------------------------- |
| `src/text-lines.ts`          | line splitting, joining and newline-terminated artefacts  |
| `src/text-list.ts`           | human-readable comma-separated lists                      |
| `src/network.ts`             | loopback URL construction                                 |
| `src/app-bundle-paths.ts`    | macOS bundle executable/plist paths                       |
| `scripts/artifact-server.ts` | artefact response assertions and temporary static servers |
| `scripts/copy-directory.ts`  | platform-correct recursive copies                         |

### Factories derive defaults

A factory may derive a default from information it already receives. In
`src/questions.ts`, `question()` defaults `map` to `qid`; `textQuestion()` is
the qid-mapped text variant and `mappedTextQuestion()` is the explicit-mapping
variant. Callers do not write the same value twice. `QuestionSpec` is derived
from `Question` in `src/types/questions.ts`, so optional question metadata does
not become a second hand-written shape.

### Dynamic module specifiers have one loader

A dynamic `import()` specifier is dependency knowledge. Repeating it copies the
module boundary across the file. Keep the literal inside one named loader and
call that loader wherever the module is needed. The literal stays inside
`import()` because bundlers need a statically analysable specifier.

```ts
// Wrong: the boundary is written out twice.
const { decodePdfImport } = await import("../application/pdf-import.ts");
const { persistDecodedPdfImport } = await import(
  "../application/pdf-import.ts"
);

// Correct: the loader owns the boundary.
const loadPdfImportModule = () => import("../application/pdf-import.ts");

const { decodePdfImport } = await loadPdfImportModule();
const { persistDecodedPdfImport } = await loadPdfImportModule();
```

The scanner fails repeated dynamic import specifiers within one source file. It
also fails technical string literals repeated across at least three script entry
points; `typeof` facts and import specifiers remain exempt.

## 10. Documentation is a quick overview 📖

Docs are read for orientation, not studied cover to cover. Keep them short:
short sentences, bullets and small tables instead of dense paragraphs. A
document answers "what is the state and where do I go next"; anything deeper
belongs in a linked document, listed under a References section at the bottom.
`AGENTS.md` and `README.md` stay leanest of all: they point to `docs/` rather
than repeat it.

## How we keep doing this ✅

Follow the [TDD cycle](../AGENTS.md#test-driven-development) for each behaviour.

| Moment       | What you do                                                               |
| ------------ | ------------------------------------------------------------------------- |
| New code     | Go through rules 1-9 before your commit.                                  |
| Old code     | Code you touch that breaks a rule is refactored or flagged, never copied. |
| New constant | Follow the steps in §4.                                                   |
| Review       | `deno task verify` must be green.                                         |
| In doubt     | `deno task verify` says which rule and which line number.                 |

`deno task verify` runs `deno fmt --check`, `deno lint`, `deno task check` and
`deno task test`. The convention check is in the test task, so a violation
produces a failing test with the file, line number and the rule itself. The
scanner has its own tests: a synthetic violation must always be found, otherwise
nobody notices that the guard is broken.

The scanner covers `src/`, `scripts/`, `main.ts` and `web/vite.config.js`,
including the `.tsx` wizard files. It also scans `site/site.css` and
`src/ui/app-styles.css` for hard-coded colours and `z-index` literals outside
`:root`, for non-token margin/padding/gap values (`site/design-tokens.css`
supplies the spacing definitions) and for translucent backgrounds on
overlay-positioned selectors. `tests/` is deliberately exempted: a literal may
appear in tests to pin down behaviour. The static inputs in `src/ui/` are
scanned. `tests/boundary-scan_test.ts` separately guards the application/PDF
import boundaries described in [architecture.md](architecture.md).

Three more mechanical checks keep the UI readable. `tests/jsx-scan.ts` parses
every `.tsx`/`.jsx` file with the TypeScript compiler and fails inline markup
inside `.map()` callbacks (`jsx-map`), function expressions in JSX attributes
(`jsx-handler`) and conditional, comparison or fallback expressions directly in
JSX props (`jsx-prop`). `findRawFallbacks` fails bare `?? []`, `?? ""`,
`?? undefined` and `?? false` outside the `or*` helpers.
`findDomEventAccessViolations` fails `currentTarget` outside
`src/ui-preact/dom-events.ts`, and `findPdfDrawCallViolations` fails PDF draw
calls outside `src/pdf/draw.ts` and `src/pdf/photo.ts` (see §1, "Decide, then
apply").
