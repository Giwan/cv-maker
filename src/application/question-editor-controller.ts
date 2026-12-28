import {
  EDITOR_QUESTION_ID_PREFIX,
  EDITOR_STEP_ID_PREFIX,
} from "../constants/editor.ts";
import { QUESTION_TYPE } from "../constants/questions.ts";
import { assert, hasContent, isPresent, orEmpty } from "../guards.ts";
import { isGroup, isOptionQuestion } from "../question-type.ts";
import { copyValue, freezeDeep } from "./immutable.ts";
import { createEditorKeyRegistry } from "./editor-key-registry.ts";
import { setCanonicalLocale } from "./question-locales.ts";
import type { Question, QuestionSet } from "../types/questions.ts";
import type {
  QuestionEditorControllerOptions,
  QuestionLocation,
} from "../types/editor.ts";

function collectQuestionIds(questions: Question[], taken: Set<string>): void {
  for (const question of questions) {
    taken.add(question.qid);
    collectQuestionIds(orEmpty(question.questions), taken);
  }
}

function usedQuestionIds(set: QuestionSet): Set<string> {
  const taken = new Set<string>();
  for (const step of set.steps) collectQuestionIds(step.questions, taken);
  return taken;
}

function usedStepIds(set: QuestionSet): Set<string> {
  return new Set(set.steps.map((step) => step.id));
}

function isValidIdSuffix(suffix: string, value: number): boolean {
  return hasContent(suffix) && Number.isSafeInteger(value);
}

function numericIdSuffix(id: string, prefix: string): number {
  const start = `${prefix}-`;
  if (!id.startsWith(start)) return 0;
  const suffix = id.slice(start.length);
  const value = Number(suffix);
  return isValidIdSuffix(suffix, value) ? value : 0;
}

function generatedId(prefix: string, taken: Set<string>): string {
  let highest = 0;
  for (const id of taken) {
    highest = Math.max(highest, numericIdSuffix(id, prefix));
  }
  return `${prefix}-${highest + 1}`;
}

function emptyQuestion(qid: string): Question {
  return { qid, type: QUESTION_TYPE.text, label: "", map: `custom.${qid}` };
}

function normaliseQuestionType(question: Question): void {
  if (isGroup(question.type)) {
    question.questions ??= [];
    delete question.map;
    return;
  }
  if (isOptionQuestion(question.type)) question.options ??= [];
  question.map ??= "";
}

export function createQuestionEditorController(
  initial: QuestionSet,
  options: QuestionEditorControllerOptions,
) {
  let draft = copyValue(initial);
  let revision = 0;
  const listeners = new Set<() => void>();
  const keys = createEditorKeyRegistry(initial);

  function emit(): void {
    revision += 1;
    listeners.forEach((listener) => listener());
  }

  function step(index: number) {
    const value = draft.steps[index];
    assert(isPresent(value), "The step does not exist.");
    return value;
  }

  function questionContainer(location: QuestionLocation): Question[] {
    let questions = step(location.stepIndex).questions;
    for (const index of location.questionPath.slice(0, -1)) {
      const parent = questions[index];
      assert(isPresent(parent), "The question does not exist.");
      parent.questions ??= [];
      questions = parent.questions;
    }
    return questions;
  }

  function questionAt(location: QuestionLocation): Question {
    const index = location.questionPath[location.questionPath.length - 1];
    const question = questionContainer(location)[index];
    assert(isPresent(question), "The question does not exist.");
    return question;
  }

  function updateQuestion(
    location: QuestionLocation,
    update: (question: Question) => void,
  ): void {
    update(questionAt(location));
    emit();
  }

  function updateStep(
    stepIndex: number,
    update: (value: QuestionSet["steps"][number]) => void,
  ): void {
    update(step(stepIndex));
    emit();
  }

  function updateSet(update: (set: QuestionSet) => void): void {
    update(draft);
    emit();
  }

  return {
    snapshot: () => freezeDeep(copyValue(draft)),
    revision: () => revision,
    stepKey: (stepIndex: number) => keys.stepKey(stepIndex),
    questionKey: (location: QuestionLocation) => keys.questionKey(location),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    replace(next: QuestionSet): void {
      draft = copyValue(next);
      keys.reset(next);
      emit();
    },
    updateQuestion,
    updateStep,
    updateSet,
    changeQuestionType(
      location: QuestionLocation,
      type: Question["type"],
    ): void {
      updateQuestion(location, (question) => {
        question.type = type;
        normaliseQuestionType(question);
      });
    },
    addStep(): void {
      draft.steps.push({
        id: generatedId(EDITOR_STEP_ID_PREFIX, usedStepIds(draft)),
        title: options.newStepTitle(setCanonicalLocale(draft)),
        questions: [],
      });
      keys.addStep();
      emit();
    },
    removeStep(stepIndex: number): void {
      draft.steps.splice(stepIndex, 1);
      keys.removeStep(stepIndex);
      emit();
    },
    addQuestion(stepIndex: number, parentPath: number[] = []): void {
      const questions = hasContent(parentPath)
        ? questionAt({
          stepIndex,
          questionPath: parentPath,
        }).questions ??= []
        : step(stepIndex).questions;
      questions.push(
        emptyQuestion(
          generatedId(EDITOR_QUESTION_ID_PREFIX, usedQuestionIds(draft)),
        ),
      );
      keys.addQuestion(stepIndex, parentPath);
      emit();
    },
    removeQuestion(location: QuestionLocation): void {
      const index = location.questionPath[location.questionPath.length - 1];
      questionContainer(location).splice(index, 1);
      keys.removeQuestion(location);
      emit();
    },
    prepareSave(now: Date): void {
      draft.version = (Number(draft.version) || 0) + 1;
      draft.updatedAt = now.toISOString();
      emit();
    },
  };
}
