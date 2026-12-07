import { QUESTION_TYPE } from "../constants/questions.ts";
import { assert, hasContent, isPresent } from "../guards.ts";
import { isGroup, isOptionQuestion } from "../question-type.ts";
import { copyValue, freezeDeep } from "./immutable.ts";
import type { Question, QuestionSet } from "../types/questions.ts";
import type { QuestionLocation } from "../types/editor.ts";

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

export function createQuestionEditorController(initial: QuestionSet) {
  let draft = copyValue(initial);
  let revision = 0;
  const listeners = new Set<() => void>();

  function emit(): void {
    revision += 1;
    listeners.forEach((listener) => listener());
  }

  function step(index: number) {
    const value = draft.steps[index];
    assert(isPresent(value), "De stap bestaat niet.");
    return value;
  }

  function questionContainer(location: QuestionLocation): Question[] {
    let questions = step(location.stepIndex).questions;
    for (const index of location.questionPath.slice(0, -1)) {
      const parent = questions[index];
      assert(isPresent(parent), "De vraag bestaat niet.");
      parent.questions ??= [];
      questions = parent.questions;
    }
    return questions;
  }

  function questionAt(location: QuestionLocation): Question {
    const index = location.questionPath[location.questionPath.length - 1];
    const question = questionContainer(location)[index];
    assert(isPresent(question), "De vraag bestaat niet.");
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

  return {
    snapshot: () => freezeDeep(copyValue(draft)),
    revision: () => revision,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    replace(next: QuestionSet): void {
      draft = copyValue(next);
      emit();
    },
    updateQuestion,
    updateStep,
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
        id: `stap-${draft.steps.length + 1}`,
        title: "Nieuwe stap",
        questions: [],
      });
      emit();
    },
    removeStep(stepIndex: number): void {
      draft.steps.splice(stepIndex, 1);
      emit();
    },
    addQuestion(stepIndex: number, parentPath: number[] = []): void {
      const questions = hasContent(parentPath)
        ? questionAt({
          stepIndex,
          questionPath: parentPath,
        }).questions ??= []
        : step(stepIndex).questions;
      questions.push(emptyQuestion(`vraag-${questions.length + 1}`));
      emit();
    },
    removeQuestion(location: QuestionLocation): void {
      const index = location.questionPath[location.questionPath.length - 1];
      questionContainer(location).splice(index, 1);
      emit();
    },
    prepareSave(now: Date): void {
      draft.version = (Number(draft.version) || 0) + 1;
      draft.updatedAt = now.toISOString();
      emit();
    },
  };
}
