import { isRequiredQuestion } from "../../application/step-validation.ts";
import {
  REQUIRED_MARKER,
  REQUIRED_MARKER_TEXT,
} from "../../constants/fields.ts";
import { WIZARD_COPY } from "../../constants/wizard.ts";
import { isGroup, isPeriod, isTextarea } from "../../question-type.ts";
import type { FieldCardProps } from "../../types/ui/fields.ts";
import type { Question } from "../../types/questions.ts";
import { CvText } from "../cv-text.tsx";
import { cardTitleId } from "./field-identity.ts";
import { CheckIcon } from "./check-icon.tsx";
import { isConditionallyHidden } from "./conditional-visibility.ts";

function isWide(question: Question): boolean {
  return isTextarea(question.type) || isPeriod(question.type) ||
    isGroup(question.type);
}

function cardClass(
  question: Question,
  filled: boolean,
  requiredError: boolean,
): string {
  const width = isWide(question) ? "card--full" : "card--half";
  const state = `${filled ? " card--filled" : ""}${
    requiredError ? " card--error" : ""
  }`;
  return `card ${width}${state}`;
}

function checkVisibility(filled: boolean): string {
  return filled ? "visible" : "hidden";
}

export function cardDataQid(scope: string, qid: string): string {
  return `${scope}${qid}`;
}

function RequiredIndication() {
  return (
    <>
      <span aria-hidden="true" class="required-marker">
        {` ${REQUIRED_MARKER}`}
      </span>
      <span class="visually-hidden">{` ${REQUIRED_MARKER_TEXT}`}</span>
    </>
  );
}

export function FieldCard(
  { question, filled, requiredError = false, scope = "", children }:
    FieldCardProps,
) {
  if (isConditionallyHidden(question.qid)) return null;
  const titleId = cardTitleId(scope, question.qid);
  const grouped = isGroup(question.type);
  return (
    <div
      class={cardClass(question, filled, requiredError)}
      data-qid={cardDataQid(scope, question.qid)}
      role={grouped ? "group" : undefined}
      aria-labelledby={grouped ? titleId : undefined}
    >
      <div class="card-head">
        <div>
          <h2 id={titleId} class="card-title">
            <CvText text={question.label} />
            {isRequiredQuestion(question) ? <RequiredIndication /> : null}
          </h2>
          {question.help
            ? (
              <p class="card-help">
                <CvText text={question.help} />
              </p>
            )
            : null}
        </div>
        <span
          class="check"
          aria-hidden="true"
          style={{ visibility: checkVisibility(filled) }}
        >
          <CheckIcon />
        </span>
      </div>
      {children}
      {requiredError
        ? (
          <p class="field-error" role="alert">
            {WIZARD_COPY.requiredFieldNotice}
          </p>
        )
        : null}
    </div>
  );
}
