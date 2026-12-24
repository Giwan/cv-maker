# Keyboard shortcuts

> Acceptance criterion from [objective.md](../../objective.md): "Keyboard
> shortcuts access makes it easier to use too". Not yet scoped in any other
> document; this file is the owner.

## Goal

Give keyboard users a small set of shortcuts for the actions they repeat most:
step navigation, draft save and PDF export. Every shortcut must be discoverable
without prior knowledge: a help dialog opened by `?` lists them, and the dialog
follows the existing focus-trap and Escape-close rules.

## Scope

First increment, core navigation only:

- next and previous wizard step;
- save draft;
- export PDF;
- open the shortcuts dialog.

Out of scope for now: single-key shortcuts that collide with text entry. Keys
must never fire while focus sits inside a text input, textarea or select. Any
future shortcut outside this set needs its own entry here.

## Notes

- The mapping between keys and actions is a pure function of its inputs (binding
  table plus the focused element), testable without a DOM.
- Shortcut labels in the dialog live in the locale dictionaries like all other
  UI text; a shortcut bound to a letter differs per layout where a label is
  rendered, but the key itself is layout-independent.
- Manual evidence for real browser key handling remains listed in
  [pwa-verification.md](../../pwa-verification.md); WKWebView receives synthetic
  `KeyboardEvent`s differently from real keystrokes, so structural tests prove
  the mapping, not the native delivery.
