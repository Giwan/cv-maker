import { WIZARD_COPY } from "../../constants/wizard.ts";
import { isGroup, isPeriod, isTextarea } from "../../question-type.ts";
import type { FieldCardProps } from "../../types/ui/fields.ts";
import type { Question } from "../../types/questions.ts";
import { cardTitleId } from "./field-identity.ts";
import { CheckIcon } from "./check-icon.tsx";

function isWide(question: Question): boolean {
  return isTextarea(question.type) || isPeriod(question.type);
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

export function FieldCard(
  { question, filled, requiredError = false, scope = "", children }:
    FieldCardProps,
) {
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
          <h2 id={titleId} class="card-title">{question.label}</h2>
          {question.help ? <p class="card-help">{question.help}</p> : null}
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
        ? <p class="field-error">{WIZARD_COPY.requiredFieldNotice}</p>
        : null}
    </div>
  );
}
