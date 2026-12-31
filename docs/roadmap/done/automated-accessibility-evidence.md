# Automated accessibility evidence

> Built: axe-core checks run in `deno task verify` through `tests/axe-check.ts`.
> This file owns what the automation covers and what it cannot prove; the
> per-claim evidence list stays in
> [accessibility evidence](../../pwa-verification.md#accessibility-evidence).

## Goal

Close the WCAG acceptance criterion in [objective.md](../../objective.md)
("primarily driven by accessibility WCAG") with automated checks that run in
`deno task verify`, instead of relying only on structural attribute tests.

## Coverage

- `axe-core` runs against the rendered Preact components in the test harness.
  Layout-dependent rules it cannot evaluate without real layout (for example
  `color-contrast`) are disabled and reported as incomplete, never silently
  passed.
- `tests/axe-check.ts` is the shared assertion helper every screen test uses.
- Violations were fixed as they surfaced; the suite is green.

## Limits

- axe in a DOM without layout sees semantics, not pixels: focus order, live
  regions, label association and ARIA usage are covered; contrast, overflow and
  touch-target size are not.
- Whatever remains manual stays listed in the linked accessibility evidence with
  its reason. This file must not be used to claim manual evidence that does not
  exist.
