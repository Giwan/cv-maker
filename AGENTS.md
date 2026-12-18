# Working instructions for this project

Read this file before adding or changing code. The full rules are in
`docs/conventions.md`; this is the short version.

## Fixed rules

1. **Small functions with clear names.** Each function does one thing. If a
   function no longer fits on one screen, split it up.
2. **One responsibility per file.** The filename says what it contains.
3. **All standalone types in `src/types/`.** Never write a `type` or `interface`
   inline in another `.ts` file. Derive unions that follow from constants there:
   `export type QuestionType = (typeof QUESTION_TYPE)[keyof typeof QUESTION_TYPE];`
4. **Strings you compare against belong in `src/constants/`.** Use
   `QUESTION_TYPE.group`, not `"group"`. Constants files are organised by topic,
   not by first consumer: a reusable category (icons, events) gets its own file
   even for the first constant.
5. **Classifications and emptiness checks through predicates.** Write
   `isGroup(question.type)`, never `question.type === QUESTION_TYPE.group`; this
   also applies when there is only one use. The same applies to `isPresent`,
   `isYes`, `isFullHeader`, `isDoneScreen` and `isPng`. Question types are in
   `src/question-type.ts`. Emptiness checks belong in `isEmpty`, `hasContent`
   and `isPresent` (`src/guards.ts`): write `isEmpty(items)`, never
   `items.length === 0` or `.filter(Boolean)`. The scanner fails bare emptiness
   checks.
6. **Reuse comes before new code.** Look first in `src/guards.ts`,
   `src/platform.ts` and `src/media.ts`.
7. **No comments in the code.** If you feel the urge to explain something,
   create a small function with a clear name. File comments may be removed; the
   filename says what it contains. The scanner fails the test when it finds
   comments in `src/`, `scripts/` or `main.ts`.
8. **English (UK)** in documentation, code and commit messages; UI text lives in
   the locale dictionaries (`src/locales/`), never inline.
9. **One level of abstraction per function.** Iteration mechanics, per-item
   logic and collection are separate named functions; the parent function is
   pure composition. See `embeddedAttachments` in `src/pdf/data.ts` as an
   example.
10. **Do not repeat ceremony and knowledge.** Validations are predicates plus
    `assert` from `src/guards.ts`, not repeated `throw new Error`. Test
    membership with `includes` over a derived array, never with
    `x === a || x === b`. Derive whatever follows from an existing source - a
    list, a type, an accept string - instead of writing it out again. Lookup
    keys for external libraries are constants too. Dynamic import specifiers are
    dependency knowledge: use one named loader for each module boundary. Colour
    literals in `site/site.css` live only in `:root` custom properties; rules
    use `var()`. Font sizes use `rem` role tokens and media queries use `em`.

## Required skills for code changes

Before writing or refactoring JavaScript or TypeScript, invoke
`clean-code-js-ts`, `narrative-code` and `helper-first`. Before finishing,
invoke `assess-clean-code`. Apply their functional core: pure decision logic,
side effects at the boundaries, and small factory or loader functions for
configured behaviour and repeated module dependencies.

## Exceptions are reusable functions

A literal that expresses a fact of the language (`Deno.build.os === "windows"`)
may appear only in a named helper function that the rest of the code reuses,
such as `isWindows()` in `src/platform.ts`. The scanner keeps a list
(`ALLOWED_LITERALS` in `tests/source-scan.ts`); a literal outside that list
fails the test, even within the same file. Need a new exception? First create a
helper with a clear name, then put it on the list, then reuse it everywhere.
`typeof` checks are exempt.

## Mandatory green after every change

```sh
deno task verify
```

That runs `deno fmt --check`, `deno lint`, `deno task check` and
`deno task test`. `tests/conventions_test.ts` automatically checks type
placement, comments, loose string comparisons, bare emptiness checks, repeated
dynamic import specifiers and repeated technical literals in scripts; violations
fail with the file and line number.

## Platform fact: the webview is WKWebView

The desktop app runs in `laufey_webview`, which embeds WKWebView on macOS. The
pitfalls are in `docs/architecture.md` (§2.5, §7); the two that affect testing
are:

- Verify tab order structurally (DOM + tabindex attributes), not with simulated
  `KeyboardEvent`s - those never move the real focus. Real keystrokes can only
  be tested manually in the running app.
- `CV_SELFTEST=1` is statically included in the compiled desktop runtime;
  broader interaction remains manual native verification.

## Checking desktop identity

For changes to desktop branding, the launcher, backend preparation or Deno, run
`deno task verify`, `deno task desktop:check` and `deno task desktop:doctor`.
Task semantics, the Deno upgrade note and the naming checks live in
`docs/architecture.md` §7 and `docs/roadmap.md`; do not restate them here.

- Native tasks require macOS/Swift; do not broaden the permissions of `verify`
  to run them as well. Never use Dock/LaunchServices resets as an automatic
  repair, and do not terminate user instances during a test.

## Updating documentation

Are you changing behaviour or files? Update `README.md` (status, tasks,
outstanding items), `docs/architecture.md` (as-built) and the relevant document
in `docs/`. UI text lives in `src/locales/` dictionaries; documentation follows
the language rule above.

Docs are quick overviews, not treatises: short sentences, bullets and small
tables; no dense paragraphs. Keep only what a reader needs at a glance; move
important detail into a linked document and list it under a References section.
This applies doubly to `AGENTS.md` and `README.md`: both stay lean and point to
`docs/` instead of duplicating it. Write and review all technical prose with the
`technical-writing` skill (`~/.config/devin/skills/technical-writing/`).
