import { controlValue } from "../dom-events.ts";
import type { SetAnswer } from "../../types/ui/fields.ts";

export function answerInput(qid: string, onAnswer: SetAnswer) {
  return controlValue((value) => onAnswer(qid, value));
}
