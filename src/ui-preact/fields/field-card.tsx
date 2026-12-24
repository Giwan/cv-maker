import { isRequiredQuestion } from "../../application/step-validation.ts";
import { ARIA_ROLE } from "../../constants/ui.ts";
import { isGroup, isPeriod, isTextarea } from "../../question-type.ts";
import { useStrings } from "../locale-context.ts";
import { hasMessage } from "../../guards.ts";
import type {
  FieldCardProps,
  FieldHelpProps,
  RequiredFieldNoticeProps,
  RequiredIndicationProps,
} from "../../types/ui/fields.ts";
import type { ResolvedQuestion } from "../../types/questions.ts";
import { CvText } from "../cv-text.tsx";
import { cardTitleId } from "./field-identity.ts";
import { CheckIcon } from "./check-icon.tsx";
import { isConditionallyHidden } from "./conditional-visibility.ts";
import { QuestionExample } from "./question-example.tsx";
import { CardHelp } from "../primitives/card-help.tsx";
import { ListenButton } from "../listen-button.tsx";
import { questionTypeIconPath } from "../question-icons.ts";
import { CardHead, CardTitle } from "../primitives/card.tsx";
import { Icon } from "../primitives/icon.tsx";
import { VisuallyHidden } from "../primitives/visually-hidden.tsx";
import { FieldError } from "../primitives/field-error.tsx";

function isWide(question: ResolvedQuestion): boolean {
  return isTextarea(question.type) || isPeriod(question.type) ||
    isGroup(question.type);
}

function groupRole(grouped: boolean) {
  return grouped ? ARIA_ROLE.group : undefined;
}

function groupLabelledBy(grouped: boolean, titleId: string) {
  return grouped ? titleId : undefined;
}

function cardClass(
  question: ResolvedQuestion,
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

function RequiredIndication({ question }: RequiredIndicationProps) {
  const strings = useStrings();
  if (!isRequiredQuestion(question)) return null;
  return (
    <>
      <span aria-hidden="true" class="required-marker">
        {` ${strings.fields.requiredMarker}`}
      </span>
      <VisuallyHidden>{` ${strings.fields.requiredMarkerText}`}</VisuallyHidden>
    </>
  );
}

function FieldHelp({ help }: FieldHelpProps) {
  if (!hasMessage(help)) return null;
  return (
    <CardHelp>
      <CvText text={help} />
    </CardHelp>
  );
}

function RequiredFieldNotice({ visible }: RequiredFieldNoticeProps) {
  const strings = useStrings();
  if (!visible) return null;
  return <FieldError>{strings.wizard.requiredFieldNotice}</FieldError>;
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
      role={groupRole(grouped)}
      aria-labelledby={groupLabelledBy(grouped, titleId)}
    >
      <CardHead>
        <div>
          <CardTitle id={titleId}>
            <Icon
              path={questionTypeIconPath(question.type)}
              size={20}
              className="card-type-icon"
            />
            <CvText text={question.label} />
            <RequiredIndication question={question} />
          </CardTitle>
          <FieldHelp help={question.help} />
          <ListenButton parts={[question.label, question.help]} />
        </div>
        <span
          class="check"
          aria-hidden="true"
          style={{ visibility: checkVisibility(filled) }}
        >
          <CheckIcon />
        </span>
      </CardHead>
      {children}
      <QuestionExample question={question} />
      <RequiredFieldNotice visible={requiredError} />
    </div>
  );
}
