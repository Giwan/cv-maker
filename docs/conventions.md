# Project conventions

Start with the documentation-first gate, then TDD and implementation. These
rules apply throughout the project and take precedence over skill examples. Use
UK English in documentation, code and commit messages.

## Documentation-first gate

Before implementing any feature or bug fix:

1. Investigate the implementation, tests and owning documentation without
   changing code. Document the problem, evidence, proposed behaviour, affected
   boundaries and testable acceptance criteria. Label unverified causes as
   hypotheses; include risks and alternatives where relevant.
2. Create or update the owning Markdown document under `docs/`, following
   [documentation ownership](#documentation-ownership). Distinguish proposed
   behaviour from verified current behaviour.
3. Use Mermaid to show the affected flow, states or interactions, including
   relevant failure paths. Keep the diagram consistent with the proposal.
4. Resolve open design questions with the user and commit the agreed
   documentation separately before writing tests or production code.
5. Follow TDD. If the design changes, update, agree and commit it before
   implementing that change. Verify acceptance criteria and document the result.

### Documentation ownership

Each fact has one home; other documents link to it. Fix summaries when they
contradict their source. Extend the existing owner before creating a topic file,
and add new documents to the index in `README.md`.

- `README.md` owns quick-start commands and the document index; status and
  outstanding work are routed through `docs/roadmap-planning.md`.
- `architecture.md` owns layer boundaries, runtime compositions and dependency
  decisions. Feature mechanisms belong in the relevant topic document.
- Documentation explains decisions, constraints, invariants and alternatives.
  Name landmark modules without transcribing function bodies, CSS classes or
  parameter lists. Keep accepted decisions and historical evidence intact.
- Use short sentences, bullets and small tables. Link deeper detail under
  References. Load `technical-writing` and finish with
  `reviewing-technical-prose`.

The enforced document budgets are 500 lines for `docs/architecture.md` and 800
for other documents in `docs/`, `README.md` and `AGENTS.md`. Split or move
material before reaching those limits. [AGENTS.md](../AGENTS.md) sets its own
stricter working budget.

## Test-driven development

Work on one observable behaviour at a time after the documentation-first gate:

1. Write the test before production code. Run it and confirm the expected
   failure. Reproduce bugs in tests.
2. Make the smallest change that passes the test, then run it again.
3. Refactor names, composition and duplication. Rerun affected tests after each
   step and keep them green.
4. Review whole touched modules and tests, then complete the
   [verification checks](#review-and-verification).

Test results rather than sequences of helper calls. Test pure decisions with
inputs and expected outputs, and effects at their boundary. For
behaviour-preserving refactors, start with passing tests; add missing coverage
of current behaviour before refactoring.

## Functional composition

Give each file one responsibility. A UI file may contain several components and
hooks serving one feature. Give functions intention-revealing names and one
level of abstraction; extract named steps for clarity even when used once.

- Pass decision inputs as arguments. Return results without mutating inputs or
  shared state. Read clocks, files, storage and the DOM at the boundary.
- Name fixed numeric values; pass variable values through configuration.
- Output is an effect: pure functions decide what to produce as data, and a
  boundary applies it. In the PDF renderer, spec modules decide and the drawing
  boundary applies their output; see [architecture](architecture.md).
- Separate orchestration, iteration, per-item logic and collection. Use small
  factories to bind configuration and dependencies.
- Treat a third nested branch, loop or callback as a signal to flatten control
  flow or extract a named step, including inside JSX.
- Prefer guard clauses. Rough guides are 20 lines per function and three
  parameters; readable intent determines the useful boundary.
- Name compound decisions, including loop guards and early returns. Name
  booleans as questions, including derived state. Put inspection such as
  `event.key` or `document.activeElement` inside the named predicate.
- Group logical steps with one blank line. Keep values beside their validation
  and separate both from effects. In components, separate hooks, guards, derived
  values, handlers and the JSX return.

Existing code is evidence rather than a template. Refactor touched violations
with tests or flag them; never copy their shape. Keep similar code separate when
it expresses rules that change independently.

## Shared decisions and helpers

Search the relevant module and shared helpers before writing new logic. Start
with `src/guards.ts` for guards, assertions and fallbacks, `src/platform.ts` for
platform facts, `src/media.ts` for media rules, and
`src/ui-preact/dom-events.ts` for event adapters. Focus helpers live in
`src/ui-preact/dom-focus.ts`.

Give repeated rules one definition. Shared logic used by two files belongs in a
shared location. Derive lists, types, selectors, accept strings and factory
defaults from the source that already knows the answer.

### Types and constants

- Put all standalone `type` and `interface` declarations in `src/types/`,
  organised by domain. Derive unions from constants rather than copying values.
- Comparison strings belong in topic-based `src/constants/` modules. A reusable
  category gets its own module even for its first value; SVG icon paths belong
  in `src/constants/icons.ts`.
- External lookup keys, CLI flags, event names, ARIA roles and shared DOM
  classes are dependency knowledge too. Give them constants rather than
  scattering literals through calls. Derive DOM selectors from their shared
  identifiers.
- A technical identifier used only within one module may stay local. Reads,
  writes and cleanup must use the same definition.

```ts
import type { QUESTION_TYPE } from "../constants/questions.ts";
export type QuestionType = (typeof QUESTION_TYPE)[keyof typeof QUESTION_TYPE];
```

### Classification, presence and validation

Use named predicates even for one use: `isGroup(question.type)`, not a direct
comparison with a constant. Primitive type checks follow the same rule: reuse
`isString`, `isRecord` and other guards instead of inspecting `typeof` inline.

Use `isEmpty` and `hasContent` for content; strings are trimmed. Use `isPresent`
for absence of `undefined` or `null`, including type narrowing. Do not use bare
length/truthiness checks for emptiness or `.filter(Boolean)`.

Use the presence fallbacks from `src/guards.ts`:

| Helper                 | Replaces             |
| ---------------------- | -------------------- |
| `orEmpty(list)`        | `list ?? []`         |
| `orElse(value, other)` | `value ?? other`     |
| `orUndefined(value)`   | `value ?? undefined` |
| `orFalse(flag)`        | `flag ?? false`      |

`orElse` may return a different fallback type. Use predicates with `assert` for
validation instead of repeating throw machinery. Keep explicit catches that
translate external-library failures into application errors.

For membership, use `includes` over candidates derived from their source rather
than repeated comparisons. When dependent access or a call may be absent and
nothing should happen, use optional chaining, such as
`element?.focus?.({ preventScroll: true })`.

### Exceptions are reusable functions

Language facts such as an OS comparison belong only inside named helpers, such
as `isWindows()` in `src/platform.ts`. Add new helpers to the corresponding
scanner allow-list and reuse them everywhere, including in the same file.

The raw-string-comparison scanner exempts `typeof`; the separate raw-type-check
scanner permits the primitive string check only inside `isString`. This scanner
distinction does not relax the predicate rule.

### Technical literals have one owner

Share repeated markup through a component rather than copying class strings. If
a class must cross a module boundary without a shared component, use `UI_CLASS`.
Derive selectors with `cssClassSelector`.

Keep each dynamic `import()` specifier inside one named loader and call that
loader wherever needed. Leave the literal inside `import()` so bundlers can
analyse it statically.

```ts
const loadPdfImportModule = () => import("../application/pdf-import.ts");

const { decodePdfImport } = await loadPdfImportModule();
const { persistDecodedPdfImport } = await loadPdfImportModule();
```

## Component composition

Follow the [architectural boundaries](architecture.md#dependency-boundaries). In
`src/ui-preact/`, compose named sections even for single-use JSX. Keep private
components and focused hooks at module scope in the feature file. Apply these
rules inside extracted components as well as exported ones.

- Give optional JSX blocks named children that return `null` when absent.
- Put data-only prop decisions in pure module-level functions, even for one-line
  rules. Call them directly in JSX, such as
  `variant={confirmButtonVariant(save)}`, without a single-use alias repeating
  the helper name. Keep simple visibility guards in the child.
- Model related props together so invalid combinations cannot compile; an
  optional action can own its label and handler.
- Separate lists from items. A `.map()` callback renders a named child with a
  stable key rather than building controls or calculating state.
- Pass matching handlers directly. Bind data or adapt DOM events through a
  module-level factory returning a named handler, even for one use. Only that
  handler reads the DOM event; submission logic stays independent of it.
- Keep draft state with its form. Use focused hooks for state and lifecycle
  spanning renders, such as focusing a newly added option.
- Give each answer change one update path. Choice lists and custom-input forms
  call the same selection handler rather than independently saving answers.

For `onSubmit={preventDefaultThen(submit)}`, only the returned handler calls
`event.preventDefault()` and then `submit()`. DOM event adaptation belongs in
`dom-events.ts`; no other module reads `currentTarget`.

Review private children and callbacks too. Each section must be identifiable
without tracing controls, event bodies or effects. Trace every user action to
its state change and consolidate duplicate update paths.

## Localised text

UI text belongs in `src/locales/`, never inline in components or in constants.
UI and PDF dictionaries have types in `src/types/locale.ts`. Components use
`useStrings()`; non-UI code receives strings as inputs. Question option values
stay canonical while labels follow the active locale.

Dictionary strings are data, not comparison tokens. Dictionary modules must not
grow string comparisons. Shared technical values in scaffolding scripts still
belong in constants.

User-facing copy must pass `deno task text:check`, also covered by the test
suite. Readability budgets and vocabulary sources live with
`src/constants/readability.ts`, `src/readability.ts` and
`src/locales/basic-words-*.ts`. Translation maintenance and current constraints:
[localisation](localisation.md#current-maintenance).

## CSS tokens

In `site/site.css` and `src/ui/app-styles.css`:

- Define colours only in `:root`; consume them with `var()`. `transparent` and
  `currentColor` remain control values rather than palette choices.
- Use named `--z-*` tokens for stacking, never numeric `z-index` literals.
- Use semantic `rem` role tokens for font sizes and `em` for media queries.
- Use the shared spacing from `site/design-tokens.css` for margin, padding, gap
  and their logical and scroll-related forms. Allowed values are `0`, `auto`,
  CSS-wide keywords and defined `var(--space-*)` tokens.
- Keep literal spacing lengths and formulas in the token owner. Outside it,
  `--space-*` definitions may only compose existing spacing tokens.
- Keep exceptions narrow and named in `ALLOWED_SPACING_EXCEPTIONS`; the current
  exception is `.visually-hidden`.

### Overlay surfaces stay opaque

Fixed and sticky surfaces sit over arbitrary content, so their backgrounds must
be opaque. Apply translucency through separate scrims or backdrops, not the
panel itself. Deliberately translucent layers require scanner allow-list
entries. Visual roles and accessibility constraints belong in
[design.md](design.md) and [public-site.md](public-site.md#editorial-design-).

## No code comments

Use small functions and intention-revealing names instead of explanatory code
comments. File descriptions are redundant with filenames and may be removed. The
scanner rejects comment lines in production sources and scripts.

## Review and verification

Review whole touched modules and tests for duplicated decisions, data and
workflows. When a rule keeps slipping, add a scanner check with tests proving
that a synthetic violation is found. Do not weaken checks to accept a violation.

After each completed change, run:

```sh
deno task verify
```

This checks formatting, lint, types and tests. For changed JSX/TSX, also run the
`react-dry-components` JSX checker separately. Follow
[AGENTS.md](../AGENTS.md#before-finishing) for skill and conditional desktop
checks. Report checks run and unresolved gaps.

Convention checks cover production `.ts`/`.tsx`, scripts, `main.ts`, the Vite
configuration and the named stylesheets. Tests may use literals to pin down
behaviour. Exact scanner scopes and exceptions belong to the tested scanner
rather than a second inventory here.

## References

- [Architecture](architecture.md) for dependency boundaries and runtime owners.
- [Localisation](localisation.md) for translation maintenance and design
  history.
- [Convention tests](../tests/conventions_test.ts) and
  [source scanner](../tests/source-scan.ts) for enforced rules and exceptions.
- [JSX scanner](../tests/jsx-scan.ts) and
  [boundary tests](../tests/boundary-scan_test.ts) for presentation constraints.
