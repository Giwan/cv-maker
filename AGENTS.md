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
   `QUESTION_TYPE.group`, not `"group"`. If the webview and Deno share the
   value, add it to `browserConstants()` in `src/ui-constants.ts`.
5. **Classifications and emptiness checks through predicates.** Write
   `isGroup(question.type)`, never `question.type === QUESTION_TYPE.group`; this
   also applies when there is only one use. The same applies to `isPresent`,
   `isYes`, `isFullHeader`, `isDoneScreen` and `isPng`. Question types are in
   `src/question-type.ts` and `src/ui/question-type.js`. Emptiness checks belong
   in `isEmpty`, `hasContent` and `isPresent` (`src/guards.ts`; in the webview
   `cvHelpers`): write `isEmpty(items)`, never `items.length === 0` or
   `.filter(Boolean)`. The scanner fails bare emptiness checks.
6. **Reuse comes before new code.** Look first in `src/guards.ts`,
   `src/platform.ts`, `src/media.ts`, `src/ui/helpers.js` and `src/ui/dom.js`.
7. **No comments in the code.** If you feel the urge to explain something,
   create a small function with a clear name. File comments may be removed; the
   filename says what it contains. The scanner fails the test when it finds
   comments in `src/`, `scripts/` or `main.ts`.
8. **English (UK)** in documentation, code and commit messages; UI text remains
   Dutch until the later i18n phase.
9. **One level of abstraction per function.** Iteration mechanics, per-item
   logic and collection are separate named functions; the parent function is
   pure composition. See `embeddedAttachments` in `src/pdf/data.ts` as an
   example.
10. **Do not repeat ceremony and knowledge.** Validations are predicates plus
    `assert` from `src/guards.ts`, not repeated `throw new Error`. Test
    membership with `includes` over a derived array, never with
    `x === a || x === b`. Derive whatever follows from an existing source — a
    list, a type, an accept string — instead of writing it out again. Lookup
    keys for external libraries are constants too.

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
`deno task test`. `tests/conventions_test.ts` automatically checks rules 3 and
4: types outside `src/types/` and loose string comparisons fail the test with
the file and line number.

## Adding a new constant

1. Put the value in the appropriate file under `src/constants/`.
2. Import it where you use it.
3. Does the webview use it too? Add it to `browserConstants()` in
   `src/ui-constants.ts`.
4. `deno task test` immediately tells you whether the served script is correct.

## Structure at a glance

- `main.ts` — window, menu, router, `POST /api` for browser development.
- `src/bindings.ts` — the contract between the webview and Deno.
- `src/session.ts` — facade; `src/store/` stores, `src/types/` describes.
- `src/pdf/` — one file per drawing component; `src/pdf.ts` is the entry point.
- `src/ui-preact/` — the production wizard (Preact/TSX), built with Vite into
  `dist/web-probe/`; the server serves it on `/`.
- `src/ui/` — the legacy question editor on `/beheer`: `editor.js` + `beheer.js`
  plus the editor-only shared scripts `helpers.js`, `dom.js`, `predicates.js`,
  `question-type.js` and `transport.js`. The server generates `/constants.js`
  from `src/ui-constants.ts`.
- `tests/` — `deno test`; `scripts/` — standalone tools.

## Platform fact: the webview is WKWebView

The desktop app runs in `laufey_webview`, which embeds WKWebView on macOS. The
pitfalls are in `docs/architecture.md` (§2.5, §7); the two that affect testing
are:

- Verify tab order structurally (DOM + tabindex attributes), not with simulated
  `KeyboardEvent`s — those never move the real focus. Real keystrokes can only
  be tested manually in the running app.
- `CV_SELFTEST=1` currently does not work in `deno desktop`: the compiled
  runtime cannot parse the dynamically imported `src/selftest.ts`.

## Checking desktop identity

For changes to desktop branding, the launcher, backend preparation or Deno:

- `deno task verify` guards configuration and pure regressions without a GUI.
- `deno task desktop:check` opens its own temporary test app on macOS, checks
  bundle registration and the window, and cleans up only its own processes.
- `deno task desktop:doctor` examines existing bundles and running project
  instances without changing them. Without an active app, the diagnosis is
  incomplete and exit code 1 follows.
- Deno upgrade: repeat the native check; `LAUFEY_DEV_DIR` is internal. The
  reference version is in `src/constants/app.ts`; deviations trigger warnings.
- Correct process metadata is **not proof of the visible Cmd+Tab name**. Check
  the registered and physical bundle path and the file display name. Assess
  Cmd+Tab, the Dock and the application menu manually for both development and
  production according to `docs/roadmap.md`.

Native tasks require macOS/Swift; do not broaden the permissions of `verify` to
run them as well. Never use Dock/LaunchServices resets as an automatic repair,
and do not terminate user instances during a test.

## Updating documentation

Are you changing behaviour or files? Update `README.md` (status, tasks,
outstanding items), `docs/architecture.md` (as-built) and the relevant document
in `docs/`. The UI remains Dutch until the later i18n phase; documentation
follows the language rule above.
