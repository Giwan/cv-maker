# Plain language and comprehension support

> Objective persona: a low-literacy user who may not speak the local language
> well ([objective.md](../../objective.md)). Real-user testing is not planned;
> this file owns the automated proxies that stand in for comprehension evidence.

## Goal

Make the wizard usable without strong reading skills, and make that property
checkable in `deno task verify` rather than asserted.

## Proxies

Four independent measures, each testable on its own:

1. **Readability budget.** Pure scoring over every locale dictionary string and
   question-set prompt: sentence length, word length, syllable estimate and the
   share of words outside a basic-vocabulary list. Thresholds live in
   `src/constants/`; a dedicated check task fails when copy drifts over them.
   Landed as `deno task text:check` (`src/readability.ts`,
   `src/locales/text-corpus.ts`) and enforced by a corpus test in `verify`.
2. **Plain-language copy.** Text flagged by the budget is rewritten, one
   dictionary at a time, keeping the `i18n:check` parity green. Landed: the
   corpus passes its budgets in both locales.
3. **Read-aloud.** One icon-only listen control in the step header speaks the
   step title and intro through `speechSynthesis`, locale-aware, with a
   localised accessible name and no control where unsupported. Question titles
   have no listen controls or automatic focus speech. Landed:
   `src/read-aloud.ts` assembles the utterance and picks the voice;
   `src/ui-preact/speech.ts` owns the synthesis boundary; `ListenButton` renders
   in `StepListen` only where speech synthesis exists.
4. **Pictogram guidance.** Each step and question type carries an icon so the
   wizard can be followed without reading labels; icons stay decorative
   (`aria-hidden`) and never carry meaning alone. Landed:
   `src/ui-preact/question-icons.ts` maps question types and known step ids to
   icon paths with a shared fallback; `FieldCard` and the step rail render them
   through `Icon`.

## Honesty note

These proxies reduce the reading burden; they do not prove comprehension.
[PWA verification](../../pwa-verification.md#external-release-evidence-matrix---open)
records independent-user comprehension as unproven; it stays open until
real-user evidence exists.
