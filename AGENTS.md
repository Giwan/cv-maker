# Working instructions

## Priorities

Prioritise correctness and safety, readable intent, functional composition, DRY,
simplicity and finally brevity. Extract named functions for clarity even when
used once. Keep pure decisions separate from effects.

## Before editing

- For every feature or bug fix, follow the
  [documentation-first gate](docs/conventions.md#documentation-first-gate):
  agree the design and Mermaid diagram, then commit the documentation before
  writing tests or production code.
- Read [project conventions](docs/conventions.md) before changing code; they
  override skill examples. Follow its TDD cycle for features and bug fixes.
- Find the relevant tests and existing helpers before adding implementation.
- Invoke `clean-code` for implementation and review; for JavaScript/TypeScript,
  also invoke `narrative-code` and `helper-first`.
- Add `clean-code-js-ts` only for an explicit JavaScript/TypeScript architecture
  review.

## Conditional guidance

- Before changing Preact components, invoke `react-dry-components` and read
  [component composition](docs/conventions.md#component-composition).
- Before desktop testing or changes to branding, the launcher, backend
  preparation or Deno, read
  [desktop verification](docs/desktop-verification.md). Never reset
  Dock/LaunchServices or terminate user instances during tests.
- For technical prose, invoke `technical-writing`, then
  `reviewing-technical-prose`. Follow
  [documentation ownership](docs/conventions.md#documentation-ownership).
- Keep this file under 60 lines. Put detailed rules in their owning document and
  link to them with an explicit condition for reading.

## Before finishing

- Review whole touched modules and tests for composition and duplicated rules;
  invoke `assess-clean-code` for code changes. Report unresolved gaps.
- For changed JSX/TSX, run the `react-dry-components` JSX checker separately
  from the full checks and trace each user action to its state change.
- After each completed change, run `deno task verify` and resolve failures.
- For desktop identity, launcher, backend preparation or Deno changes, also run
  `deno task desktop:check` and `deno task desktop:doctor`.
- Update the document that owns any changed fact. Report checks run and skills
  invoked; do not present unverified work as complete.
