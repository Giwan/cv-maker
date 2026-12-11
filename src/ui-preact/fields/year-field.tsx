import { useState } from "preact/hooks";
import { ARIA_ROLE } from "../../constants/ui.ts";
import { isYearInputValid } from "../../application/answer-validation.ts";
import { systemClock } from "../../clock.ts";
import {
  AUTOCOMPLETE_OFF,
  DEFAULT_YEAR_PLACEHOLDER,
  EARLIEST_YEAR,
  NUMERIC_INPUT_MODE,
  YEAR_INPUT_LENGTH,
  YEAR_PATTERN,
  yearRangeErrorText,
  YEARS_AHEAD,
} from "../../constants/fields.ts";
import { hasContent } from "../../guards.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import type { Question } from "../../types/questions.ts";
import { FieldError } from "../primitives/field-error.tsx";
import { sameText, useLocalMirror } from "../use-local-mirror.ts";
import { digitsOnly } from "./digits-only.ts";
import { cardTitleId, fieldErrorId, fieldInputId } from "./field-identity.ts";

function initialText(value: unknown): string {
  return typeof value === "string" ? value : "";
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
        inputmode={NUMERIC_INPUT_MODE}
        pattern={YEAR_PATTERN}
        maxlength={YEAR_INPUT_LENGTH}
        placeholder={question.placeholder ?? DEFAULT_YEAR_PLACEHOLDER}
        autocomplete={AUTOCOMPLETE_OFF}
        aria-labelledby={cardTitleId(scope, question.qid)}
        aria-describedby={showError ? errorId : undefined}
        aria-invalid={showError ? "true" : "false"}
        value={text}
        onInput={(event) => handleInput(event.currentTarget.value)}
        onBlur={() => setTouched(true)}
      />
      {showError
        ? (
          <FieldError id={errorId} role={ARIA_ROLE.status}>
            {yearRangeErrorText(minYear(question), maxYear(question))}
          </FieldError>
        )
        : null}
    </label>
  );
}
