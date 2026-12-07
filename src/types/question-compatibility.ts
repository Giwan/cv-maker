import type { QUESTION_COMPATIBILITY_KIND } from "../constants/question-compatibility.ts";

export interface QuestionSetReference {
  id: string;
  version: number;
}

export type MatchingQuestionCompatibility = {
  kind: typeof QUESTION_COMPATIBILITY_KIND.matching;
};

export type SameSetDifferentVersionCompatibility = {
  kind: typeof QUESTION_COMPATIBILITY_KIND.sameSetDifferentVersion;
  usedVersion: number;
  currentVersion: number;
};

export type UnknownSetQuestionCompatibility = {
  kind: typeof QUESTION_COMPATIBILITY_KIND.unknownSet;
  usedId: string;
  currentId: string;
};

export type QuestionCompatibility =
  | MatchingQuestionCompatibility
  | SameSetDifferentVersionCompatibility
  | UnknownSetQuestionCompatibility;
