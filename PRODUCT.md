# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

CV-Maker serves people who want a guided CV workflow in Nederlands or English.
The product owner includes low-literacy users and people with low computer
confidence in the primary audience.

## Product purpose

CV-Maker helps a person complete a CV through seven guided steps and export it
as a real PDF. The live preview uses the same PDF renderer as the export
(`README.md`, `docs/design.md` §9).

## Positioning

The local-first workflow keeps draft handling on the device, makes browser
storage an explicit opt-in, and embeds the draft in the exported PDF for later
reopening (`README.md`, `docs/privacy-and-storage.md`).

## Operating context

- The same Preact and TypeScript app runs as a static browser/PWA and as a
  desktop app on macOS and Windows (`README.md`).
- The macOS desktop shell embeds WKWebView (`AGENTS.md`).
- A person can switch between Nederlands and English across the interface and
  PDF (`README.md`).

## Capabilities and constraints

- Operation stays offline and makes no external requests (`docs/design.md` §7).
- The qid-keyed answer model and shared repeatable-group path remain the source
  of truth (`src/questions.ts`, `src/ui-preact/fields/group-field.tsx`).
- The preview remains a real PDF, with no separate HTML approximation
  (`docs/design.md` §9).
- Browser drafts stay temporary by default, and on-device saving requires
  explicit opt-in (`docs/privacy-and-storage.md`).
- ClearCV applies app-wide, with the approved interactive outline deviation and
  immediate dialog exit gap recorded in `docs/design.md`. The public website and
  PDF export templates stay unchanged, as confirmed by the product owner.
- The referenced additional component sticker sheets were not supplied, and the
  product owner accepted that evidence gap.

## Brand commitments

The product name remains CV-Maker. ClearCV names the application design system.
The existing CV-Maker logo, favicon, PWA icons and desktop icons remain
unchanged, as confirmed by the product owner.

## Evidence on hand

- `README.md` records the current capabilities, platforms, and tasks.
- `docs/design.md` records the ClearCV application system and wizard behaviour
  contracts. `docs/public-site.md` owns the public site's Macaw & Sand system.
- `docs/privacy-and-storage.md` owns the storage and privacy contract.
- The product owner supplied
  `cv_maker_work_experience_audio_icons_shortcuts.html` and the written ClearCV
  specification as the canonical visual sources.

## Product principles

- Guide completion before presenting density.
- Use plain language in Nederlands and English.
- Report storage and privacy state explicitly.
- Treat accessibility as the minimum acceptance level.
- Keep the workflow local and offline.

## Accessibility & inclusion

The ClearCV target is WCAG 2.2 AA/AAA with 44px minimum interactive targets, as
confirmed by the product owner. Interactive outlines must reach 3:1 on every
surface. Primary and secondary text pairs target AAA, while tinted state
containers target AA. Structural checks and automated tests cover DOM order,
targets and contrast. Real keystrokes and focus movement remain manual
verification in the running WKWebView app (`AGENTS.md`).
