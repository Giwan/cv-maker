import { useState } from "preact/hooks";
import { ARIA_ROLE } from "../../constants/ui.ts";
import { isYearInputValid } from "../../application/answer-validation.ts";
import { systemClock } from "../../clock.ts";
import {
  AUTOCOMPLETE_OFF,
  EARLIEST_YEAR,
  NUMERIC_INPUT_MODE,
  YEAR_INPUT_LENGTH,
  YEAR_PATTERN,
  YEARS_AHEAD,
} from "../../constants/fields.ts";
import { hasContent } from "../../guards.ts";
import { useStrings } from "../locale-context.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import type { ResolvedQuestion } from "../../types/questions.ts";
import { FieldError } from "../primitives/field-error.tsx";
import { sameText, useLocalMirror } from "../use-local-mirror.ts";
import { digitsOnly } from "./digits-only.ts";
import { cardTitleId, fieldErrorId, fieldInputId } from "./field-identity.ts";

function initialText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function minYear(question: ResolvedQuestion): number {
  return question.min ?? EARLIEST_YEAR;
}

function maxYear(question: ResolvedQuestion): number {
  return question.max ?? systemClock.now().getFullYear() + YEARS_AHEAD;
}

function reportableValue(question: ResolvedQuestion, text: string): string {
  return isYearInputValid(question, text) ? text : "";
}

function isCompleteYear(text: string): boolean {
  return text.length === YEAR_INPUT_LENGTH;
}

function isInvalidYear(question: ResolvedQuestion, text: string): boolean {
  return hasContent(text) && !isYearInputValid(question, text);
}

function errorVisible(
  question: ResolvedQuestion,
  text: string,
  touched: boolean,
): boolean {
  if (!isInvalidYear(question, text)) return false;
  return touched || isCompleteYear(text);
}

export function YearField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const strings = useStrings();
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
        placeholder={question.placeholder ?? strings.fields.yearPlaceholder}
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
            {strings.fields.yearRangeErrorText(
              minYear(question),
              maxYear(question),
            )}
          </FieldError>
        )
        : null}
    </label>
  );
}
