import { systemClock } from "../clock.ts";
import { codedError } from "../coded-error.ts";
import { UI_ERROR } from "../constants/errors.ts";
import { DEFAULT_LOCALE } from "../constants/locale.ts";
import { assert, isPresent, orElse } from "../guards.ts";
import { questionSetLocale, resolveQuestionSet } from "./resolve-questions.ts";
import type {
  SessionController,
  SessionControllerOptions,
  SessionListener,
  SessionSnapshot,
} from "../types/application.ts";
import type { Locale } from "../types/locale.ts";
import type { ConceptFile } from "../types/session.ts";
import type { TemplateId } from "../types/template.ts";
import type { ResolvedQuestionSet } from "../types/questions.ts";
import {
  createDraft,
  removeAnswer as removeDraftAnswer,
  setAnswer as setDraftAnswer,
  setLastStepId,
  setPhotoHidden as setDraftPhotoHidden,
  setTemplateId,
  touchUpdatedAt,
} from "./draft-operations.ts";
import { copyValue, freezeDeep } from "./immutable.ts";

function lastStepIndex(stepCount: number): number {
  return Math.max(0, stepCount - 1);
}

function isNoOpStepWithoutConcept(
  concept: ConceptFile | null,
  stepIndex: number,
  target: number,
): boolean {
  return !isPresent(concept) && stepIndex === target;
}

function isAlreadyVisitingTarget(
  concept: ConceptFile | null,
  stepIndex: number,
  target: number,
  targetStepId: string,
): boolean {
  return stepIndex === target && concept?.ui.lastStepId === targetStepId;
}

export function createSessionController(
  options: SessionControllerOptions,
): SessionController {
  const clock = options.clock ?? systemClock;
  const questionSet = freezeDeep(copyValue(options.questions));
  const listeners = new Set<SessionListener>();
  let revision = 0;
  let locale: Locale = options.locale ?? DEFAULT_LOCALE;
  let concept = isPresent(options.initialConcept)
    ? freezeDeep(copyValue(options.initialConcept))
    : null;
  const resolvedQuestions = new Map<Locale, ResolvedQuestionSet>();

  function questions(): ResolvedQuestionSet {
    const cached = resolvedQuestions.get(locale);
    if (isPresent(cached)) return cached;
    const resolved = freezeDeep(resolveQuestionSet(questionSet, locale));
    resolvedQuestions.set(locale, resolved);
    return resolved;
  }

  function clampStepIndex(stepIndex: number): number {
    const last = lastStepIndex(questions().steps.length);
    return Math.min(Math.max(0, stepIndex), last);
  }

  function stepIndexFor(value: ConceptFile | null): number {
    const index = questions().steps.findIndex((step) =>
      step.id === value?.ui.lastStepId
    );
    return index >= 0 ? index : 0;
  }

  let stepIndex = stepIndexFor(concept);

  function currentStepId(): string {
    return orElse(questions().steps[stepIndex]?.id, "");
  }

  function snapshot(): SessionSnapshot {
    return freezeDeep({
      revision,
      questions: questions(),
      locale,
      questionLocale: questionSetLocale(questionSet, locale),
      concept,
      stepIndex,
    });
  }

  function emit(): void {
    const current = snapshot();
    [...listeners].forEach((listener) => listener(current));
  }

  function publish(): void {
    revision += 1;
    emit();
  }

  function requireConcept(): ConceptFile {
    assert(isPresent(concept), codedError(UI_ERROR.missingConcept));
    return concept;
  }

  function stampDraft(draft: ConceptFile): ConceptFile {
    return setLastStepId(touchUpdatedAt(draft, clock), currentStepId());
  }

  function startNewConcept(): void {
    concept = createDraft(questionSet, options.appVersion, clock);
    stepIndex = 0;
    publish();
  }

  function adoptConcept(adopted: ConceptFile): void {
    concept = freezeDeep(copyValue(adopted));
    stepIndex = stepIndexFor(concept);
    publish();
  }

  function clearConcept(): void {
    concept = null;
    stepIndex = 0;
    publish();
  }

  function setAnswer(qid: string, value: unknown): void {
    concept = stampDraft(setDraftAnswer(requireConcept(), qid, value));
    publish();
  }

  function removeAnswer(qid: string): void {
    concept = stampDraft(removeDraftAnswer(requireConcept(), qid));
    publish();
  }

  function setTemplate(templateId: TemplateId): void {
    concept = stampDraft(setTemplateId(requireConcept(), templateId));
    publish();
  }

  function setPhotoHidden(hidden: boolean): void {
    concept = stampDraft(setDraftPhotoHidden(requireConcept(), hidden));
    publish();
  }

  function goToStep(nextStepIndex: number): void {
    const target = clampStepIndex(nextStepIndex);
    const targetStepId = orElse(questions().steps[target]?.id, "");
    if (isNoOpStepWithoutConcept(concept, stepIndex, target)) return;
    if (isAlreadyVisitingTarget(concept, stepIndex, target, targetStepId)) {
      return;
    }
    stepIndex = target;
    if (isPresent(concept)) {
      concept = setLastStepId(touchUpdatedAt(concept, clock), targetStepId);
    }
    publish();
  }

  function setLocale(next: Locale): void {
    if (locale === next) return;
    locale = next;
    publish();
  }

  function subscribe(listener: SessionListener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  return {
    snapshot,
    subscribe,
    startNewConcept,
    adoptConcept,
    clearConcept,
    setAnswer,
    removeAnswer,
    setTemplate,
    setPhotoHidden,
    goToStep,
    setLocale,
  };
}
