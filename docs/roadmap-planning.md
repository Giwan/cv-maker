# Roadmap planning - CV-maker

The pilot is finished and the PoC approved - the project continues. Code state:
[architecture.md](architecture.md); design decisions: §10 of the
[data model](data-model.md).

This file is the overview only. Finished work is summarised in
[roadmap/done/completed.md](roadmap/done/completed.md); open items have one
detail file under [roadmap/open/](roadmap/open/) and deferred or exploratory
items under [roadmap/v2/](roadmap/v2/).

## Status

| # | Feature                                              | Status    | Detail                                                                                  |
| - | ---------------------------------------------------- | --------- | --------------------------------------------------------------------------------------- |
| 1 | Localisation (app, PDF, editor, public site)         | ✅ built  | [localisation.md](localisation.md)                                                      |
| 2 | Central question management (organisation, e.g. UWV) | 🔲 design | [central-question-management.md](roadmap/open/central-question-management.md)           |
| 3 | Load a previously created CV and continue editing    | ✅ built  | [completed.md](roadmap/done/completed.md)                                               |
| 4 | Support for multiple templates                       | ✅ built  | [multiple-templates.md](roadmap/done/multiple-templates.md)                             |
| 5 | Keyboard shortcuts                                   | ✅ built  | [keyboard-shortcuts.md](roadmap/done/keyboard-shortcuts.md)                             |
| 6 | Automated accessibility evidence                     | ✅ built  | [automated-accessibility-evidence.md](roadmap/done/automated-accessibility-evidence.md) |
| 7 | Plain language and comprehension support             | ✅ built  | [plain-language-and-comprehension.md](roadmap/done/plain-language-and-comprehension.md) |

Central question management (2) is sequenced after localisation (1) so
institutions submit a stable multilingual `QuestionSet` format.

DOCX export is dropped: an exported PDF embeds the draft (`cv-data.json`), so
"Bestaande CV openen" already gives the user an editable path back into the
wizard.

## v2 💡

Deferred and exploratory items live under [roadmap/v2/](roadmap/v2/):

- [Windows desktop build](roadmap/v2/windows-verification.md) - deferred; the
  PWA covers Windows.
- [E-mail with PDF before erasing](roadmap/v2/email-pdf.md) - deferred;
  privacy-first, no backend.
- [Smaller ideas](roadmap/v2/ideas.md) - privacy timer, draft encryption.
