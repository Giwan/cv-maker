import { useState } from "preact/hooks";
import { isYearInputValid } from "../../application/answer-validation.ts";
import { systemClock } from "../../clock.ts";
import {
  DEFAULT_YEAR_PLACEHOLDER,
  EARLIEST_YEAR,
  YEAR_INPUT_LENGTH,
  yearRangeErrorText,
  YEARS_AHEAD,
} from "../../constants/fields.ts";
import { hasContent } from "../../guards.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import type { Question } from "../../types/questions.ts";
import { sameText, useLocalMirror } from "../use-local-mirror.ts";
import { cardTitleId, fieldErrorId, fieldInputId } from "./field-identity.ts";

function initialText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function digitsOnly(text: string): string {
  return text.replace(/[^0-9]/g, "").slice(0, YEAR_INPUT_LENGTH);
}

function minYear(question: Question): number {
  return question.min ?? EARLIEST_YEAR;
}

function maxYear(question: Question): number {
  return question.max ?? systemClock.now().getFullYear() + YEARS_AHEAD;
}

function reportableValue(question: Question, text: string): string {
  return isYearInputValid(question, text) ? text : "";
}

function isCompleteYear(text: string): boolean {
  return text.length === YEAR_INPUT_LENGTH;
}

function isInvalidYear(question: Question, text: string): boolean {
  return hasContent(text) && !isYearInputValid(question, text);
}

function errorVisible(
  question: Question,
  text: string,
  touched: boolean,
): boolean {
  if (!isInvalidYear(question, text)) return false;
  return touched || isCompleteYear(text);
}

export function YearField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const id = fieldInputId(scope, question.qid);
  const errorId = fieldErrorId(scope, question.qid);
  const mirror = useLocalMirror(initialText(value), sameText);
  const [touched, setTouched] = useState(false);
  const text = mirror.local;
  const showError = errorVisible(question, text, touched);

  const handleInput = (input: string) => {
    const cleaned = digitsOnly(input);
    const reported = reportableValue(question, cleaned);
    mirror.update(cleaned, reported);
    onAnswer(question.qid, reported);
  };

  return (
    <label class="field" for={id}>
      <input
        id={id}
        type="text"
        inputmode="numeric"
        pattern="[0-9]{4}"
        maxlength={YEAR_INPUT_LENGTH}
        placeholder={question.placeholder ?? DEFAULT_YEAR_PLACEHOLDER}
        autocomplete="off"
        aria-labelledby={cardTitleId(scope, question.qid)}
        aria-describedby={showError ? errorId : undefined}
        aria-invalid={showError ? "true" : "false"}
        value={text}
        onInput={(event) => handleInput(event.currentTarget.value)}
        onBlur={() => setTouched(true)}
      />
      {showError
        ? (
          <p id={errorId} class="field-error" role="status">
            {yearRangeErrorText(minYear(question), maxYear(question))}
          </p>
        )
        : null}
    </label>
  );
}
