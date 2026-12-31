import { isRequiredQuestion } from "../../application/step-validation.ts";
import { ARIA_ROLE, HEADING_TAG, UI_CLASS } from "../../constants/ui.ts";
import { isGroup, isPeriod, isPhoto, isTextarea } from "../../question-type.ts";
import { useStrings } from "../locale-context.ts";
import { hasMessage, isPresent } from "../../guards.ts";
import type {
  CardCheckStatusProps,
  ContactCardHeadProps,
  FieldCardHeaderProps,
  FieldCardProps,
  FieldHelpProps,
  FieldTitleProps,
  RequiredFieldNoticeProps,
  RequiredIndicationProps,
  StandardCardHeadProps,
} from "../../types/ui/fields.ts";
import type { ResolvedQuestion } from "../../types/questions.ts";
import { CvText } from "../cv-text.tsx";
import { classNames } from "../class-names.ts";
import { cardTitleId, fieldHelpId, helpDescribedBy } from "./field-identity.ts";
import { CheckIcon } from "./check-icon.tsx";
import { QuestionExample } from "./question-example.tsx";
import { CardHelp } from "../primitives/card-help.tsx";
import { questionIconPath } from "../question-icons.ts";
import { Card, CardHead, CardTitle } from "../primitives/card.tsx";
import { Icon } from "../primitives/icon.tsx";
import { VisuallyHidden } from "../primitives/visually-hidden.tsx";
import { FieldError } from "../primitives/field-error.tsx";
import { isContactFullWidthQid } from "./contact-layout.ts";

function isWide(question: ResolvedQuestion): boolean {
  return isTextarea(question.type) || isPeriod(question.type);
}

function cardWidthClass(
  question: ResolvedQuestion,
  contact: boolean,
): string {
  if (contact) {
    return isContactFullWidthQid(question.qid) ? "card--full" : "card--half";
  }
  if (isGroup(question.type)) return "group-section";
  return isWide(question) ? "card--full" : "card--half";
}

function groupRole(grouped: boolean) {
  return grouped ? ARIA_ROLE.group : undefined;
}

function groupLabelledBy(grouped: boolean, titleId: string) {
  return grouped ? titleId : undefined;
}

function groupDescribedBy(
  grouped: boolean,
  question: ResolvedQuestion,
  scope: string,
) {
  return grouped ? helpDescribedBy(question, scope) : undefined;
}

function cardStateClass(filled: boolean, requiredError: boolean): string {
  return classNames(
    filled ? "card--filled" : undefined,
    requiredError ? "card--error" : undefined,
  );
}

function contactPhotoClass(
  question: ResolvedQuestion,
  contact: boolean,
): string | undefined {
  return contact && isPhoto(question.type) ? "question-card--photo" : undefined;
}

function cardSpanStyle(
  inGroup: boolean,
  span: number | undefined,
): Record<string, string> | undefined {
  return inGroup && isPresent(span) && span > 1
    ? { "--card-span": String(span) }
    : undefined;
}

function cardClass(
  question: ResolvedQuestion,
  filled: boolean,
  requiredError: boolean,
  contact: boolean,
): string {
  return classNames(
    UI_CLASS.questionCard,
    cardWidthClass(question, contact),
    contact ? "question-card--contact" : undefined,
    contactPhotoClass(question, contact),
    cardStateClass(filled, requiredError),
  );
}

function checkStyle(filled: boolean) {
  return {
    visibility: filled ? "visible" : "hidden",
    opacity: filled ? 1 : 0,
  };
}

function CardCheckStatus({ filled }: CardCheckStatusProps) {
  const strings = useStrings();
  if (!filled) return null;
  return <VisuallyHidden>{strings.fields.cardFilledStatus}</VisuallyHidden>;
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

function FieldHelp({ help, id }: FieldHelpProps) {
  if (!hasMessage(help)) return null;
  return (
    <CardHelp id={id}>
      <CvText text={help} />
    </CardHelp>
  );
}

function ContactFieldHelp({ help, id }: FieldHelpProps) {
  if (!hasMessage(help)) return null;
  return (
    <VisuallyHidden id={id}>
      <CvText text={help} />
    </VisuallyHidden>
  );
}

function bodyFieldHelp(
  question: ResolvedQuestion,
  grouped: boolean,
  inGroup: boolean,
): FieldHelpProps["help"] {
  if (!grouped && !inGroup) return null;
  return question.help;
}

function FieldTitle(
  { question, titleId, hidden = false, as }: FieldTitleProps,
) {
  return (
    <CardTitle id={titleId} hidden={hidden} as={as}>
      <Icon
        path={questionIconPath(question)}
        size={20}
        className="card-type-icon"
      />
      <CvText text={question.label} />
      <RequiredIndication question={question} />
    </CardTitle>
  );
}

function StandardCardHead(
  { question, titleId, filled, helpId }: StandardCardHeadProps,
) {
  return (
    <CardHead>
      <div>
        <FieldTitle question={question} titleId={titleId} />
        <FieldHelp help={question.help} id={helpId} />
      </div>
      <span
        class="check"
        aria-hidden="true"
        style={checkStyle(filled)}
      >
        <CheckIcon />
      </span>
      <CardCheckStatus filled={filled} />
    </CardHead>
  );
}

function GroupChildHead({ question, titleId, as }: FieldTitleProps) {
  return (
    <CardHead>
      <FieldTitle question={question} titleId={titleId} as={as} />
    </CardHead>
  );
}

function contactHeaderHelp(
  question: ResolvedQuestion,
): FieldHelpProps["help"] {
  if (isPhoto(question.type) || isGroup(question.type)) return null;
  return question.help;
}

function ContactCardHead(
  { question, titleId, helpId, as }: ContactCardHeadProps,
) {
  return (
    <>
      <FieldTitle question={question} titleId={titleId} hidden as={as} />
      <ContactFieldHelp help={contactHeaderHelp(question)} id={helpId} />
    </>
  );
}

function shouldHideCardTitle(
  question: ResolvedQuestion,
  grouped: boolean,
  inGroup: boolean,
): boolean {
  return grouped || (inGroup && isPeriod(question.type));
}

function hiddenTitleTag(inGroup: boolean): FieldTitleProps["as"] {
  return inGroup ? HEADING_TAG.groupChild : HEADING_TAG.card;
}

function FieldCardHeader(
  {
    question,
    titleId,
    filled,
    grouped,
    inGroup,
    helpId,
    contact = false,
  }: FieldCardHeaderProps,
) {
  if (contact) {
    return (
      <ContactCardHead
        question={question}
        titleId={titleId}
        helpId={helpId}
        as={hiddenTitleTag(inGroup)}
      />
    );
  }
  if (shouldHideCardTitle(question, grouped, inGroup)) {
    return (
      <FieldTitle
        question={question}
        titleId={titleId}
        hidden
        as={hiddenTitleTag(inGroup)}
      />
    );
  }
  if (inGroup) {
    return (
      <GroupChildHead
        question={question}
        titleId={titleId}
        as={HEADING_TAG.groupChild}
      />
    );
  }
  return (
    <StandardCardHead
      question={question}
      titleId={titleId}
      filled={filled}
      helpId={helpId}
    />
  );
}

function RequiredFieldNotice({ visible }: RequiredFieldNoticeProps) {
  const strings = useStrings();
  if (!visible) return null;
  return <FieldError>{strings.wizard.requiredFieldNotice}</FieldError>;
}

export function FieldCard(
  {
    question,
    filled,
    requiredError = false,
    scope = "",
    inGroup = false,
    contact = false,
    span,
    children,
  }: FieldCardProps,
) {
  const titleId = cardTitleId(scope, question.qid);
  const helpId = fieldHelpId(scope, question.qid);
  const grouped = isGroup(question.type);
  return (
    <Card
      className={cardClass(question, filled, requiredError, contact)}
      style={cardSpanStyle(inGroup, span)}
      dataQid={cardDataQid(scope, question.qid)}
      role={groupRole(grouped)}
      labelledBy={groupLabelledBy(grouped, titleId)}
      describedBy={groupDescribedBy(grouped, question, scope)}
    >
      <FieldCardHeader
        question={question}
        titleId={titleId}
        filled={filled}
        grouped={grouped}
        inGroup={inGroup}
        helpId={helpId}
        contact={contact}
      />
      {children}
      <FieldHelp
        help={bodyFieldHelp(question, grouped, inGroup)}
        id={helpId}
      />
      <QuestionExample question={question} />
      <RequiredFieldNotice visible={requiredError} />
    </Card>
  );
}
