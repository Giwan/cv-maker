# Localisation

Use the maintenance guide for current work. The accepted design record below
preserves the implementation plan and its product decisions; completed steps are
historical instructions, not a fresh verification report.

## Current maintenance

- `src/constants/locale.ts` owns supported locales and the default.
  `src/locales.ts` owns selection and text resolution. Locale selection remains
  ephemeral; storage policy and its exceptions live in
  [privacy and storage](privacy-and-storage.md#browser-persistence-policy).
- Add and maintain UI/PDF dictionaries through `src/types/locale.ts` and
  `src/locales/`. Keep stored question values separate from translated labels,
  following the [data model](data-model.md).
- Public-site fragments, locale routes and launch/return links are owned by
  [public-site.md](public-site.md#static-build-). Shared runtime placement is in
  [architecture.md](architecture.md).
- Run `deno task i18n:check` for dictionary parity. Use the separate
  `deno task i18n:stub <path>` command for a review artefact; translations are
  drafted locally and reviewed by a human before commit. Follow
  [conventions](conventions.md#localised-text) for readability and full checks.
- PDF fonts remain constrained to WinAnsi through `src/pdf/fonts.ts`. Wider
  scripts require an explicit embedded-font design; see the open product
  decisions in the record below. Future institutional loading is owned by
  [institutional-distribution.md](institutional-distribution.md).

Readability uses Flesch (en-GB) and Flesch-Douma (nl-NL) metrics. The English
basic vocabulary derives from the New General Service List 1.2 (Browne, Culligan
and Phillips, CC BY-SA 4.0); the Dutch vocabulary derives from subtitle
frequency data. Vocabulary data lives in `src/locales/basic-words-*.ts`.

## Accepted design record

The following plan and decisions are retained as accepted history. Current
storage scope follows the linked maintenance policy, including its non-personal
UI-preference exception.

> Design for making the wizard, PDF, editor and public site multilingual. Phases
> 1 and 2 landed: `nl-NL` and `en-GB` dictionaries cover the app, PDF, editor
> and public site, and `QuestionSet` text is `LocalisedText`. Phase 3
> (institutional distribution) remains open. Sequenced before institutional
> distribution so institutions build on a stable multilingual `QuestionSet`
> format.

## Goal and constraints 🎯

Non-Dutch-speaking clients should use the wizard and read the public site in
their own language, and institutions should author question sets in more than
one language. The privacy-first, backend-free architecture stays: locales ship
as static files in the existing artefact, and translations are produced locally,
never through a runtime service.

Two hard constraints shape the plan:

- **PDF fonts are WinAnsi-only.** `src/pdf/fonts.ts` embeds
  `StandardFonts.Helvetica`, which covers Dutch and British English but throws
  on characters outside WinAnsi (Polish `ł`, Turkish `ğ`, Cyrillic, CJK). Phase
  1 locales must stay inside WinAnsi; wider scripts need an embedded TTF/OTF
  subset plus `@pdf-lib/fontkit`, which is separate work.
- **Zero implicit browser storage.** `tests/conventions_test.ts` bans
  `localStorage`, `sessionStorage` and cookies, and reserves IndexedDB for the
  draft store. Locale selection is therefore ephemeral in Phase 1 (Step 7).

Order matters. Institutional distribution
([institutional-distribution.md](institutional-distribution.md)) loads question
sets asynchronously and submits them through a reviewed pipeline; changing the
`QuestionSet` schema afterwards would rework that design. So the sequence is:

| Phase | Scope                                                        | Depends on |
| ----- | ------------------------------------------------------------ | ---------- |
| 1     | Multilingual `QuestionSet`, app and PDF dictionaries, editor | -          |
| 2     | Public site (`site/`, `build-pages-artifact.ts`)             | 1          |
| 3     | Institutional distribution on the multilingual format        | 1          |

## Invariants ✅

These hold across the whole design and drive the implementation plan:

- **`qid`s stay language-independent.** Answers are keyed by `qid`; a language
  switch changes rendered labels only, never the draft.
- **Stored values keep the question set's canonical form.** Canonical means the
  set's own `locale`, not the UI locale. Each option resolves to a
  `{ value, label }` pair: `value` is the canonical-locale string and is what
  answers store; `label` is the active-locale display text. `PRESENT`
  (`"heden"`), `ANSWER_YES` and `ANSWER_NO` are stored tokens compared in
  `src/answers.ts`, `src/constants/fields.ts` and `src/pdf/`; dictionaries
  supply their display words. Embedded `cv-data.json` keeps working unchanged
  because it stores raw answers plus the set id/version, never resolved text.
- **One resolver, one fallback rule.** A missing locale string falls back to the
  set's canonical locale for question content and to `DEFAULT_LOCALE` for app
  strings, never to a `qid` or key. When the active locale is not one of the
  set's declared `locales`, question content resolves in the canonical locale.
- **Pure core, side effects at the boundary.** Schema resolution and dictionary
  lookup are pure functions; `navigator.languages`, `navigator.language`,
  storage and the Preact render tree sit at the edges. `src/locales/` and
  `src/locales.ts` import no Preact, so the application and PDF import
  boundaries in `tests/source-scan.ts` stay green; the UI hook lives under
  `src/ui-preact/`.

## Phase 1 implementation plan 🗺️

Ordered, testable steps. Each lands green under `deno task verify`.

### Step 1 - locale types, constants and resolver

- `src/types/locale.ts`: `Locale` derived from `SUPPORTED_LOCALES`;
  `LocalisedText = string | Partial<Record<Locale, string>>`; `UiStrings` and
  `PdfStrings` interfaces (filled in Steps 4 and 6).
- `src/constants/locale.ts`: add `SUPPORTED_LOCALES = ["nl-NL", "en-GB"]` and
  `DEFAULT_LOCALE`; British English is the final app fallback.
- `src/constants/questions.ts` owns `DEFAULT_QUESTION_SET_CANONICAL_LOCALE`; it
  stays Dutch so existing canonical answer tokens do not move.
- `src/locales.ts`: pure `resolveText(text, locale, fallback)`;
  `isLocale`/`isSupportedLocale` predicates via `includes` over
  `SUPPORTED_LOCALES`, so no literal comparisons and no scanner exemption.
- Tests: resolver returns the requested locale, falls back, handles a plain
  string, never returns a key or empty string.

### Step 2 - multilingual QuestionSet schema

- `src/types/questions.ts`: `Question.label`/`help`/`placeholder`/`addLabel`,
  `Step.title`/`intro` and `QuestionSet.title` become `LocalisedText`.
  `QuestionSet` gains optional `locales?: Locale[]`; absent means the set
  declares only its canonical `locale`. `set.locale` stays a plain string: a
  set's canonical language may precede app support for it.
- `options` stays `LocalisedText[]` in the schema, aligned by index. The
  resolved `{ value, label }` shape is a view concern (Step 3), not stored form.
- `src/validate.ts`: a `LocalisedText` map must contain the canonical locale;
  missing non-canonical locales are a warning or error chosen at the call
  boundary (hard error for institutions later, warning for local drafts).
- No `SCHEMA_VERSION` bump: plain strings remain valid `LocalisedText` and
  `locales` is optional, so existing files and drafts stay valid.
  `src/questions.ts` defaults stay Dutch for now; their `en-GB` maps land in
  Step 5.
- Tests first: schema accepts string and map forms, rejects a map missing the
  canonical locale, reports incomplete translations by `qid` path.

### Step 3 - question resolution layer

- `src/application/resolve-questions.ts`: `resolveQuestionSet(set, locale)` and
  `resolveQuestion(question, locale)` return a resolved view - plain strings for
  text fields and `options` as `{ value, label }[]`, where `value` resolves in
  the canonical locale and `label` in the active one. Recursive for group
  children. Pure; the only place `resolveText` meets questions.
- Resolved view types (`ResolvedOption`, `ResolvedQuestion`,
  `ResolvedQuestionSet`) live in `src/types/questions.ts` next to `Question`.
- Wire consumers to the resolved view: `AnswerFieldProps.question` becomes the
  resolved type. `RadioField`, `RatingField`, `PicklistField` and `SelectField`
  compare and store `option.value` while rendering `option.label`;
  `mergedOptions` in `PicklistField` merges stored canonical values and shows
  their labels. `src/resume.ts` takes the resolved set: `mapRating` finds the
  level by `value` and emits the `label`; `mapPicklist` resolves stored values
  to labels while custom entries pass through. Conditional visibility and the
  PDF predicates keep comparing stored canonical tokens (`ANSWER_YES`,
  `ANSWER_NO`), which never change under a locale switch.
- The session controller and wizard services receive the resolved set; locale
  switching re-resolves and swaps it while `answers` stay keyed by `qid`.
- Tests: resolved set preserves `qid`s and structure; a stored `"Ja"` stays
  checked under `en-GB`; rating level and picklist labels resolve; a set without
  the active locale falls back to canonical.

### Step 4 - UI dictionaries

- `src/locales/ui-nl-NL.ts` and `src/locales/ui-en-GB.ts` implement `UiStrings`.
  Move user-facing copy out of `src/constants/`: `ui.ts`, `wizard.ts`,
  `finish.ts`, `fields.ts`, `storage-ui.ts`, `editor.ts`, `start.ts`,
  `shutdown.ts`, `pwa.ts`, `preview.ts`, `photo.ts`, `browser-tabs.ts`,
  `browser-storage.ts` and the Dutch prompts in `save-dialog.ts`.
  String-building helpers (`stepCountText`, `groupItemLabel`,
  `yearRangeErrorText`, `storedSummaryText` and friends) become dictionary
  functions or take the strings as parameters.
- Month tokens `"01"` to `"12"` live once in `src/constants/months.ts`. The
  dictionaries map those stable tokens to labels, and stored period validation
  uses the tokens rather than display labels. `GROUP_ITEM_LABELS` moves into the
  dictionary keyed by group `qid`, falling back to the resolved group label.
- `src/validate.ts` and `src/questions-io.ts` messages move behind the
  dictionary: typed codes resolved at the UI boundary, or a strings parameter -
  whichever keeps the domain layer free of UI concerns.
- `toLocaleString`/`toLocaleDateString` call sites take the active `Locale`.
- `strings(locale)` is a pure lookup in `src/locales.ts`; a small Preact
  context/hook under `src/ui-preact/` supplies `UiStrings` to components. It
  must not leak into `src/locales/` or `src/application/`: the boundary scan
  forbids Preact in their transitive closure.
- Tests: dictionaries have identical key sets (compile-time type plus a runtime
  parity test); no component imports a Dutch constant directly.

### Step 5 - localise the default question set

- `defaultQuestions()` gains `en-GB` maps for every `label`, `help`,
  `placeholder`, `addLabel`, `Step.title`/`intro` and `title`; `LANGUAGE_LEVELS`
  and the `Ja`/`Nee` options become `LocalisedText` maps whose `nl-NL` entries
  keep the exact current strings, so stored answers and `qid`s are untouched.
- The set declares `locales: ["nl-NL", "en-GB"]`; `set.locale` stays `"nl-NL"`
  as canonical.
- Tests: `resolveQuestionSet(defaultQuestions(), "en-GB")` renders English
  labels while `value`s stay canonical; a draft answered in `nl-NL` resumes
  correctly under `en-GB`.

### Step 6 - PDF strings

- A `PdfStrings` slice (section titles, the present-term, `Rijbewijs`, `Cijfer`,
  `Geen diploma`, the attachment description, date formats) travels in the
  render context (`Ctx` in `src/types/pdf.ts`), supplied by `renderPdf`'s
  caller. `src/pdf/` cannot import UI copy, so strings arrive as data.
- Sentinel split: `PRESENT`, `ANSWER_YES` and `ANSWER_NO` stay stored compare
  tokens in `src/constants/answers.ts`; `periodText`, the licence line,
  `drawNoDiploma` and friends render dictionary words. The display word for
  `Ja`/`Nee` lives in the set's option labels (Step 5); `heden`'s lives in
  `PdfStrings`.
- `loadCvPdf` throws typed error codes (constants in `src/constants/pdf.ts`)
  instead of Dutch messages; the UI boundary (`use-pdf-import`, `errorMessage`)
  maps codes to `UiStrings`. The same applies to the oversized/invalid-PDF
  asserts in `src/pdf/data.ts`.
- `CV_EXPANSION_CAPITALIZED` and the `cv` abbreviation expansion stay constant:
  "curriculum vitae" is identical in `nl-NL` and `en-GB`.
- Tests: an `en-GB` render shows translated section titles and `present` while
  stored answers stay `heden`; import failures surface translated messages.

### Step 7 - language selection and switcher

- `pickLocale(candidates, supported)` in `src/locales.ts`: URL launch param (a
  constant, also used by Phase 2 site links), then the first supported
  `navigator.languages` entry, then `navigator.language`, then the English
  `DEFAULT_LOCALE`. Ephemeral by design: nothing is written to storage,
  preserving the zero-implicit-storage contract. Remembering the last choice
  (for example inside the draft record) is a later product decision.
- Effective question locale per set: the UI locale when the set declares it,
  else the canonical locale, with a subtle notice that questions remain in the
  set's language (Product decisions).
- Switcher: a segmented radio control in `app-topbar.tsx` listing
  `SUPPORTED_LOCALES` directly; with two locales a dropdown would hide the very
  alternative a non-reader needs. Full endonyms appear at wider widths and
  compact language codes below 560 px. Switching re-resolves the set and
  rerenders - the draft, keyed by `qid`, is untouched.
- Accessibility: sync `document.documentElement.lang` and keep `document.title`
  via `useDocumentTitle` on every locale change (WCAG 2.2 SC 3.1.1).
  `index.html`'s `lang="en"` becomes the pre-hydration default.
- Desktop shell chrome follows the active locale: `UiLocaleProvider` publishes
  the locale through the `setUiLocale` binding, the desktop shell rebuilds the
  application menu, native save dialogs receive the export locale, and HTTP
  fallback responses use the request's `lang` parameter. The shutdown fallback
  `confirm()` uses the active locale because the app supplies that question.
- Tests: precedence order, unknown-locale rejection, stored answers survive a
  switch, the `lang` attribute follows.

### Step 8 - editor locale support

- `EditorApp` gains a locale selector over the set's declared `locales`; every
  text field shows one input per locale (the canonical locale always editable).
- Options edit as aligned per-option rows across the active locales, never as
  independent free-form textareas per locale - independent editing lets option
  counts drift and silently corrupts value/label alignment. Enforce equal counts
  before saving.
- Save/export runs the Step 2 completeness check and warns per `qid` path;
  adding a locale scaffolds empty maps and registers it in `locales`.
- Tests: editing `en-GB` leaves `nl-NL` intact; the completeness report lists
  missing `qid`/field paths; option rows stay aligned across locales.

### Step 9 - translation scaffolding

- `scripts/i18n-scaffold.ts`: walks `UiStrings`, `PdfStrings`,
  `PublicSiteStrings` and question sets, including array entries and non-string
  leaves; it prints missing keys per locale and optionally writes stub entries
  into a review file the translator (human or local model) fills in.
  Deterministic output, no network calls. `deno task i18n:check` is read-only
  and fails on missing keys in committed files. `deno task i18n:stub <path>` is
  the separate write-enabled review-file command.
- Translations are drafted locally and reviewed by a human before commit;
  `en-GB` entries stay marked draft until reviewed.

### Step 10 - scan and convention fit

- Dictionary files under `src/locales/` are data, not compare strings:
  `findRawStringComparisons` only flags `===`/`!==` literals, so plain string
  properties need no `ALLOWED_LITERALS` entry. Locale membership tests use
  `includes` over `SUPPORTED_LOCALES`.
- `findRepeatedTechnicalLiterals` scans only `main.ts` and `scripts/*.ts` and
  fails a literal repeated across three or more files: scripts import locale
  constants instead of repeating `"nl-NL"`.
- All standalone types stay in `src/types/`; `src/locales/` and `src/locales.ts`
  import no Preact so the application/PDF boundary scan stays green. The Preact
  hook lives under `src/ui-preact/` only.
- Document the dictionary-as-data convention in `conventions.md`; update
  `architecture.md` and `README.md` as the steps land.

## Phase 2 - public site (landed) ✅

`site/pages/<locale>/*.html` contains one static fragment set per locale,
assembled by [`build-public-site.ts`](../scripts/build-public-site.ts) and then
combined by [`build-pages-artifact.ts`](../scripts/build-pages-artifact.ts);
requirements live in [public-site.md](public-site.md). British English is the
default and keeps the root URLs; Dutch lives under `/nl/` with Dutch slugs.
Static hosting has no server-side locale redirect, so language choice uses
explicit links rather than automatic page redirects.

Routes live in `src/constants/public-site.ts`; `src/public-site.ts` derives
relative links and locale-aware app launch/return URLs. Page metadata,
navigation labels and footer copy live in `src/locales/site-*.ts`; the shared
template renders the correct `lang`, `hreflang` alternates, visible language
navigation and localised chrome. App links carry `?lang=` into `pickLocale`, and
the app's link back to the site follows the active locale.

## Phase 3 - distribution on the multilingual format 📦

With the schema stable, implement
[institutional-distribution.md](institutional-distribution.md): async
`QuestionSet` loading with startup/resume compatibility checks, browser editor
persistence and institution ID protection, subpath routing and on-demand service
worker caching. Institution submissions declare supported locales per set; the
review checks extend to translation completeness.

## Product decisions ✅

Decided for Phases 1 and 2:

- PDF language follows the active UI locale; no separate export-time picker.
- UI chrome always follows the user's locale; question content falls back to the
  set's canonical locale when the set does not declare the active one, with a
  visible notice.
- Locale selection is ephemeral (URL param, then `navigator.languages`, then
  `navigator.language`, then the English `DEFAULT_LOCALE`); nothing persists in
  Phase 1.
- Desktop shell chrome and `main.ts` HTTP fallback strings follow the active or
  requested locale; menu navigation preserves the active webview locale in the
  target URL, and the app-supplied shutdown fallback question follows the active
  locale.
- The static site uses explicit language links rather than browser-language
  redirects, because it contains no JavaScript or server logic.

Still open:

- Which locales ship beyond `nl-NL` and `en-GB`, and who reviews translations?
- Should remembered drafts later carry the last-used locale inside the draft
  record (configuration, not new personal data - needs a
  `privacy-and-storage.md` sign-off)?
- Non-WinAnsi scripts need embedded fonts (`@pdf-lib/fontkit` plus a TTF/OTF
  subset) - a separate project, not Phase 1.

## Non-goals and costs ⚠️

- No RTL layout work; WinAnsi-covering locales only (see constraints).
- No runtime translation requests: every string ships in the artefact, so each
  added dictionary grows the bundle. `i18n:check` keeps key parity honest but
  does not reduce review effort.
- The editor stays desktop-only until Phase 3; browser question management is
  out of scope here.
- Phases 1 and 2 cover `nl-NL` and `en-GB` only; further locales are dictionary,
  fragment and route additions, not architecture changes.

## References 📖

- [institutional-distribution.md](institutional-distribution.md) - Phase 3
  design exploration
- [public-site.md](public-site.md) - site requirements and external claims
- [data-model.md](data-model.md) - `qid` and `QuestionSet` identity rules
- [privacy-and-storage.md](privacy-and-storage.md) - storage and consent
  contracts the locale choice must respect
- [pwa-contracts.md](pwa-contracts.md) - browser storage contracts
- [conventions.md](conventions.md) - code conventions and the source scan
- [roadmap-planning.md](roadmap-planning.md) - where this sits among open items
