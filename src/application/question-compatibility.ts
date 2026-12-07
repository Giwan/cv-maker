import { QUESTION_COMPATIBILITY_KIND } from "../constants/question-compatibility.ts";
import type {
  QuestionCompatibility,
  QuestionSetReference,
  UnknownSetQuestionCompatibility,
} from "../types/question-compatibility.ts";
import type { QuestionSet } from "../types/questions.ts";
import type { ConceptFile } from "../types/session.ts";
import { copyValue } from "./immutable.ts";

export function questionCompatibility(
  used: QuestionSetReference,
  current: QuestionSet,
): QuestionCompatibility {
  if (used.id !== current.id) {
    return {
      kind: QUESTION_COMPATIBILITY_KIND.unknownSet,
      usedId: used.id,
      currentId: current.id,
    };
  }
  if (used.version !== current.version) {
    return {
      kind: QUESTION_COMPATIBILITY_KIND.sameSetDifferentVersion,
      usedVersion: used.version,
      currentVersion: current.version,
    };
  }
  return { kind: QUESTION_COMPATIBILITY_KIND.matching };
}

export function isUnknownSetCompatibility(
  compatibility: QuestionCompatibility,
): compatibility is UnknownSetQuestionCompatibility {
  return Object.is(compatibility.kind, QUESTION_COMPATIBILITY_KIND.unknownSet);
}

export function isSameSetDifferentVersionCompatibility(
  compatibility: QuestionCompatibility,
): boolean {
  return Object.is(
    compatibility.kind,
    QUESTION_COMPATIBILITY_KIND.sameSetDifferentVersion,
  );
}

export function conceptUsingQuestionSet(
  concept: ConceptFile,
  questions: QuestionSet,
): ConceptFile {
  const next = copyValue(concept);
  next.questions = { id: questions.id, version: questions.version };
  return next;
}
