import { BRITISH_ENGLISH_LOCALE, DUTCH_LOCALE } from "./locale.ts";
import type { Locale } from "../types/locale.ts";
import type { ReadabilityBudget } from "../types/readability.ts";

export const READABILITY_BUDGETS: Record<Locale, ReadabilityBudget> = {
  [DUTCH_LOCALE]: {
    minWords: 8,
    maxAvgWordsPerSentence: 20,
    minScore: 60,
    maxRareWordRatio: 0.35,
  },
  [BRITISH_ENGLISH_LOCALE]: {
    minWords: 8,
    maxAvgWordsPerSentence: 20,
    minScore: 60,
    maxRareWordRatio: 0.35,
  },
};
