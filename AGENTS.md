# Working instructions for this project

Use test-driven development (TDD) for every feature and bug fix. Build the
behaviour by composing small, pure functions. Keep side effects at the edges.
Follow Don't Repeat Yourself (DRY): give each rule a single source of truth.
When goals conflict, prioritise correctness and safety, then readable intent,
functional composition, DRY, simplicity and finally brevity.

## Before writing code

- Invoke `clean-code` for implementation and review. For JavaScript and
  TypeScript, also invoke `narrative-code` and `helper-first`.
- For Preact components, invoke `react-dry-components` before writing or
  reviewing JSX. Apply the composition rules below even when nothing repeats.
- Add `clean-code-js-ts` only for an explicit JavaScript or TypeScript
  architecture review. [Project conventions](docs/conventions.md) take
  precedence over skill examples.
- Find the tests for the behaviour and look for existing helpers in
  `src/guards.ts` (including the `orEmpty`, `orElse`, `orUndefined`, `orFalse`
  fallbacks), `src/platform.ts`, `src/media.ts`, `src/ui-preact/dom-events.ts`
  for UI event handlers and the relevant module.

## Test-driven development

Work on one observable behaviour at a time.

1. **Red.** Write a test before changing production code. For a bug, reproduce
   it in the test. Run the test and confirm it fails for the expected reason.
2. **Green.** Make the smallest change that passes the test. Run it again.
3. **Refactor.** Improve names, extract pure functions and remove duplication.
   Rerun the affected tests after each step. Keep them green.

4. **Review.** Apply the [completion checks](#before-finishing) to the full
   change. Passing tests alone do not finish the work.

Test results, not the sequence of helper calls. For a refactor that preserves
behaviour, start with passing tests. If coverage is missing, write a test that
captures the current behaviour first.

## Group related lines

Use one blank line between logical steps, not between every statement. In
components, separate hooks, guards, derived values, handlers and the JSX return.
Keep a value beside its validation and separate both from side effects.

## Compose pure functions

- Separate orchestration from implementation. Name each step after what it
  achieves, even if only one caller needs it.
- Pass all decision inputs as arguments. The same inputs must produce the same
  result without mutating inputs or shared state.
- Read the clock, files, storage or DOM at the boundary. Pass those values into
  the pure core, then apply the result at the boundary.
- Output is an effect too. Pure functions decide what to produce and return it
  as data; one boundary writes it. See
  [Decide, then apply](docs/conventions.md#decide-then-apply).
- Treat existing code as evidence, not as a template. When code you touch breaks
  a rule, refactor it test-first or flag it. Never copy its shape.
- Compose named steps by passing each result to the next. Separate iteration,
  per-item logic and collection. See `embeddedAttachments` in `src/pdf/data.ts`.
- Use small factories to bind configuration and dependencies. Test pure
  decisions with inputs and expected outputs. Test effects at their boundary.
- Treat a third nested branch, loop or callback as a signal to refactor. Flatten
  control flow with guard clauses or extract a named step. Check callbacks
  inside JSX too, not just indentation in function bodies.

## Compose small UI components

- In `src/ui-preact/`, compose named sections even for single-use JSX. Keep
  private components and focused hooks at module scope in the same file.
- Apply this rule inside extracted components too. Give optional JSX blocks
  named children that return `null` when absent.
- Put prop decisions that need only data in pure module-level functions, even
  for one-line rules. Call the named helper directly in JSX:
  `variant={confirmButtonVariant(save)}`. Avoid single-use aliases that repeat
  the helper's name. Keep simple visibility guards in the child. Reserve hooks
  for state and lifecycle.
- Model related props together so invalid combinations cannot compile. For
  example, an optional action can own both its label and its handler.
- Separate the list from the item. A `.map()` callback should render a named
  child with a stable key, not build a control tree or calculate its state.
- Pass matching handlers directly. To bind data or adapt a DOM event, use a
  module-level factory that returns a named handler, even for a single use. For
  `onSubmit={preventDefaultThen(submit)}`, only the returned handler calls
  `event.preventDefault()` and then `submit()`. Keep JSX free of inline event
  bodies and the submission logic independent of DOM events.
- Keep draft state with the form that edits it. Extract a focused hook when an
  interaction spans renders, such as focusing a newly added option.
- Give each answer change one path. For example, `PicklistField` should compose
  `PicklistChoices` and `PicklistCustomForm`. Both should call the same
  selection handler rather than independently building and saving answers.

## Apply DRY

- Give repeated technical identifiers one constant across reads, writes and
  cleanup. Keep constants such as `INERT_ATTRIBUTE` local to their only module.
- Simplify guards before extracting predicates. Use `includes` for one value
  against alternatives. Use optional chaining for dependent access or calls when
  absence means doing nothing.
- Name remaining compound decisions even on first use, including loop guards and
  early returns. Prefer `shouldInertSibling(sibling, element)` to inline checks.
- Reuse existing helpers before writing new ones. Look for the same decision
  expressed in different ways, not just identical lines.
- If a rule changes, how many places need editing? Extract shared decisions into
  pure functions and derive related values from one definition.
- Keep similar code separate when it represents rules that change independently.

## Fixed rules

1. **One responsibility per file.** A UI file can contain several components and
   hooks that serve the same feature.
2. **All standalone types in `src/types/`.** Never write a `type` or `interface`
   inline in another `.ts` file. Derive unions that follow from constants there:
   `export type QuestionType = (typeof QUESTION_TYPE)[keyof typeof QUESTION_TYPE];`
3. **Strings you compare against belong in `src/constants/`.** Use
   `QUESTION_TYPE.group`, not `"group"`. Constants files are organised by topic,
   not by first consumer: a reusable category (icons, events) gets its own file
   even for the first constant.
4. **Classifications and emptiness checks through predicates.** Write
   `isGroup(question.type)`, never `question.type === QUESTION_TYPE.group`; this
   also applies when there is only one use. The same applies to `isPresent`,
   `isYes`, `isFullHeader`, `isDoneScreen` and `isPng`. Question types are in
   `src/question-type.ts`. Emptiness checks belong in `isEmpty`, `hasContent`
   and `isPresent` (`src/guards.ts`): write `isEmpty(items)`, never
   `items.length === 0` or `.filter(Boolean)`. The scanner fails bare emptiness
   checks.
5. **No comments in the code.** If you feel the urge to explain something,
   create a small function with a clear name. File comments may be removed; the
   filename says what it contains. The scanner fails the test when it finds
   comments in `src/`, `scripts/` or `main.ts`.
6. **English (UK)** in documentation, code and commit messages; UI text lives in
   the locale dictionaries (`src/locales/`), never inline.
7. **Derive, do not duplicate.** Use predicates with `assert` from
   `src/guards.ts` for validation and `includes` on a derived array for
   membership. Derive lists, types and accept strings from their source. Store
   external lookup keys as constants. Use one named loader per dynamic import
   specifier.
8. **Use CSS tokens.** In `site/site.css` and `src/ui/app-styles.css`, define
   colours and `z-index` layers only in `:root` and reference them with `var()`.
   Margin, padding and gap use the shared `--space-*` tokens from
   `site/design-tokens.css`. Use `rem` role tokens for font sizes and `em` for
   media queries. Overlays keep opaque surfaces: a `position: fixed` or `sticky`
   element must not have a translucent background — the scanner fails the test.

## Exceptions are reusable functions

A literal that expresses a fact of the language (`Deno.build.os === "windows"`)
may appear only in a named helper function that the rest of the code reuses,
such as `isWindows()` in `src/platform.ts`. The scanner keeps a list
(`ALLOWED_LITERALS` in `tests/source-scan.ts`); a literal outside that list
fails the test, even within the same file. Need a new exception? First create a
helper with a clear name, then put it on the list, then reuse it everywhere.
`typeof` checks are exempt.

## Before finishing

Run the `react-dry-components` JSX checker on changed JSX and TSX files. Follow
the skill's instructions. This check is separate from `deno task verify`.

Review the whole changed component, including private children and callbacks.
Can you identify each section without tracing controls, event bodies or effects?
Trace each user action to its state change. Extract any hidden responsibilities
and consolidate duplicate update paths.

Invoke `assess-clean-code` to review the code and tests. Check the entire diff
for duplicated rules, data and workflows. Review the modules you touched, not
just the changed lines. When a rule keeps slipping, add a scanner check.

Your final report lists the skills you invoked, the `assess-clean-code` score
and any gap you left open. After each completed change, run the full checks and
resolve any failures:

```sh
deno task verify
```

That runs `deno fmt --check`, `deno lint`, `deno task check` and
`deno task test`. `tests/conventions_test.ts` automatically checks type
placement, comments, loose string comparisons, bare emptiness checks and
fallbacks, bare JSX handlers and prop decisions, `currentTarget` outside
`dom-events.ts`, PDF draw calls outside `src/pdf/draw.ts`, presentation-layer
imports and repeated dynamic import specifiers and technical literals in
scripts; violations fail with the file and line number.

## Platform fact: the webview is WKWebView

The desktop app runs in `laufey_webview`, which embeds WKWebView on macOS. The
pitfalls are in `docs/architecture.md` (§2.5) and
`docs/desktop-verification.md`; the two that affect testing are:

- Verify tab order structurally (DOM + tabindex attributes), not with simulated
  `KeyboardEvent`s - those never move the real focus. Real keystrokes can only
  be tested manually in the running app.
- `CV_SELFTEST=1` is statically included in the compiled desktop runtime;
  broader interaction remains manual native verification.

## Checking desktop identity

For changes to desktop branding, the launcher, backend preparation or Deno, run
`deno task verify`, `deno task desktop:check` and `deno task desktop:doctor`.
Task semantics, the Deno upgrade note and the naming checks live in
`docs/desktop-verification.md` and `docs/roadmap-planning.md`; do not restate
them here.

- Native tasks require macOS/Swift; do not broaden the permissions of `verify`
  to run them as well. Never use Dock/LaunchServices resets as an automatic
  repair, and do not terminate user instances during a test.

## Updating documentation

Are you changing behaviour or files? Update the document that **owns** the fact:
`README.md` (status, tasks, outstanding items) or the relevant document in
`docs/` (`README.md` indexes them). `docs/architecture.md` is the exception: it
records only layer boundaries, runtime compositions and decisions, and links to
the owning doc for everything else. UI text lives in `src/locales/`
dictionaries; documentation follows the language rule above.

Three rules keep the set readable:

- **One fact, one home.** A fact lives in its owning document; everywhere else
  links to it. Never retell a mechanism in a second document - when the two
  disagree, the owner is right and the copy is a bug.
- **Docs own the why.** Decisions, constraints, invariants and alternatives
  belong in docs; the code already shows the what. Name landmark files and
  modules for orientation, but do not transcribe function bodies, CSS classes or
  parameter lists.
- **Budgets are enforced.** The conventions test fails when
  `docs/architecture.md` exceeds 500 lines or any other document in `docs/`,
  `README.md` or `AGENTS.md` exceeds 800. Adding to a full document means
  splitting or moving detail to the owner, not growing the file.

Docs are quick overviews, not treatises: short sentences, bullets and small
tables; no dense paragraphs. Keep only what a reader needs at a glance; move
important detail into a linked document and list it under a References section.
Write and review all technical prose with the `technical-writing` skill
(`~/.config/devin/skills/technical-writing/`) and finish with its
`reviewing-technical-prose` checklist.
