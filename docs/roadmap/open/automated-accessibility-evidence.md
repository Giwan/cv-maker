# Automated accessibility evidence

> Extends the open manual-evidence list in
> [pwa-verification.md](../../pwa-verification.md) §7. This file owns the
> automation plan; pwa-verification owns what each claim still needs.

## Goal

Close the WCAG acceptance criterion in [objective.md](../../objective.md)
("primarily driven by accessibility WCAG") with automated checks that run in
`deno task verify`, instead of relying only on structural attribute tests.

## Plan

- Run `axe-core` against the rendered Preact components in the existing test
  harness. Layout-dependent rules axe cannot evaluate without real layout (for
  example `color-contrast`) are reported separately, not silently passed.
- Add one shared assertion helper so every screen test opts into the check
  without duplicating setup.
- Fix violations as they surface; each fix lands with its own test change.

## Limits

- axe in a DOM without layout sees semantics, not pixels: focus order, live
  regions, label association and ARIA usage are covered; contrast, overflow and
  touch-target size are not.
- Whatever remains manual stays listed in pwa-verification §7 with its reason.
  This file must not be used to claim manual evidence that does not exist.
