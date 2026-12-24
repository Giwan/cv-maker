import type { Locale } from "./locale.ts";

export interface TextMetrics {
  sentences: number;
  words: number;
  avgWordsPerSentence: number;
  avgSyllablesPerWord: number;
}

export type ReadabilityIssueKind =
  | "sentence-length"
  | "readability"
  | "rare-words";

export interface ReadabilityIssue {
  kind: ReadabilityIssueKind;
  value: number;
  limit: number;
}

export interface ReadabilityBudget {
  minWords: number;
  maxAvgWordsPerSentence: number;
  minScore: number;
  maxRareWordRatio: number;
}

export interface ReadabilityTarget {
  path: string;
  locale: Locale;
  text: string;
}

export interface ReadabilityFailure extends ReadabilityTarget {
  issues: ReadabilityIssue[];
}
