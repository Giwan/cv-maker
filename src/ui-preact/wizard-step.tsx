import { CHECK_ICON_PATH } from "../constants/icons.ts";
import { isAnswerFilled } from "../application/answer-validation.ts";
import {
  hasMissingRequiredQuestions,
  isRequiredQuestion,
} from "../application/step-validation.ts";
import { UNMIGRATED_FIELD_NOTICE } from "../constants/fields.ts";
import { PREVIEW_UNAVAILABLE_NOTICE } from "../constants/preview.ts";
import { WIZARD_COPY } from "../constants/wizard.ts";
import { hasContent, isEmpty, isPresent } from "../guards.ts";
import type { PhotoPort } from "../types/application.ts";
import type {
  QuestionCardProps,
  StepHeaderProps,
  WizardStepProps,
} from "../types/ui/wizard.ts";
import { AnswerField, isAnswerFieldType } from "./fields/answer-field.tsx";
import { CvText } from "./cv-text.tsx";
import { PreviewScreen } from "./preview-screen.tsx";
import { StepFooterNavigation } from "./wizard-chrome.tsx";
import { FieldCard } from "./fields/field-card.tsx";
import { MissingSummary } from "./missing-summary.tsx";
import { Notice } from "./notice.tsx";
import { useDocumentTitle } from "./use-document-title.ts";
import { CardHelp } from "./primitives/card-help.tsx";
import { FieldError } from "./primitives/field-error.tsx";
import { ScreenTitle } from "./primitives/screen-title.tsx";
import { ScreenHeader, ScreenSubtitle } from "./primitives/screen.tsx";

function answerValue(
  answers: Record<string, unknown>,
  qid: string,
): unknown {
  return answers[qid];
}

function requiredErrorVisible(
  question: QuestionCardProps["question"],
  filled: boolean,
  showRequiredErrors: boolean,
): boolean {
  return showRequiredErrors && isRequiredQuestion(question) && !filled;
}

function QuestionCard(
  { question, answers, showRequiredErrors, photo, onAnswer }: QuestionCardProps,
) {
  const value = answerValue(answers, question.qid);
  const filled = isAnswerFilled(question, value);
  const requiredError = requiredErrorVisible(
    question,
    filled,
    showRequiredErrors,
  );
  return (
    <FieldCard
      question={question}
      filled={filled}
      requiredError={requiredError}
    >
      {isAnswerFieldType(question.type)
        ? (
          <AnswerField
            key={question.qid}
            question={question}
            value={value}
            photo={photo}
            onAnswer={onAnswer}
          />
        )
        : <CardHelp>{UNMIGRATED_FIELD_NOTICE}</CardHelp>}
    </FieldCard>
  );
}

function StepHeader({ title, intro, stepIndex, totalSteps }: StepHeaderProps) {
  useDocumentTitle(title);
  return (
    <ScreenHeader>
      <div class="app-header__row">
        <ScreenTitle focusKey={title} preventScroll={false}>
          <CvText text={title} />
        </ScreenTitle>
        <span class="screen-count">
          {stepIndex + 1} / {totalSteps}
        </span>
      </div>
      {intro
        ? (
          <ScreenSubtitle>
            <CvText text={intro} />
          </ScreenSubtitle>
        )
        : null}
    </ScreenHeader>
  );
}

function EmptyStepContent(
  { concept, preview, exportServices, finish, photoPort, onBack }: {
    concept: WizardStepProps["concept"];
    preview: WizardStepProps["preview"];
    exportServices: WizardStepProps["exportServices"];
    finish: WizardStepProps["finish"];
    photoPort: PhotoPort | undefined;
    onBack: () => void;
  },
) {
  if (isPresent(concept) && isPresent(preview)) {
    return (
      <PreviewScreen
        concept={concept}
        preview={preview}
        exportServices={exportServices}
        finish={finish}
        photoPort={photoPort}
        onBack={onBack}
      />
    );
  }
  return (
    <div class="card card--full">
      <CardHelp>{PREVIEW_UNAVAILABLE_NOTICE}</CardHelp>
    </div>
  );
}

function isFinalStep(stepIndex: number, totalSteps: number): boolean {
  return stepIndex === totalSteps - 1;
}

function ArrivalNotice({ text }: { text: string }) {
  return (
    <Notice iconPath={CHECK_ICON_PATH} ok>
      <p>
        <CvText text={text} />
      </p>
    </Notice>
  );
}

export function WizardStep(
  {
    step,
    stepIndex,
    totalSteps,
    nextTitle,
    answers,
    concept,
    showRequiredErrors,
    missingRequired,
    arrivalNotice,
    photo,
    preview,
    exportServices,
    finish,
    onAnswer,
    onGoToStep,
  }: WizardStepProps,
) {
  const validationVisible = showRequiredErrors &&
    hasMissingRequiredQuestions(step, answers);
  const summaryVisible = isFinalStep(stepIndex, totalSteps) &&
    hasContent(missingRequired);
  return (
    <>
      <StepHeader
        title={step.title}
        intro={step.intro}
        stepIndex={stepIndex}
        totalSteps={totalSteps}
      />
      {isPresent(arrivalNotice) ? <ArrivalNotice text={arrivalNotice} /> : null}
      {validationVisible
        ? (
          <FieldError>
            {WIZARD_COPY.requiredStepNotice}
          </FieldError>
        )
        : null}
      {summaryVisible
        ? (
          <MissingSummary
            groups={missingRequired ?? []}
            onGoToStep={onGoToStep}
          />
        )
        : null}
      <div class="cards">
        {step.questions.map((question) => (
          <QuestionCard
            key={question.qid}
            question={question}
            answers={answers}
            showRequiredErrors={validationVisible}
            photo={photo}
            onAnswer={onAnswer}
          />
        ))}
        {isEmpty(step.questions)
          ? (
            <EmptyStepContent
              concept={concept}
              preview={preview}
              exportServices={exportServices}
              finish={finish}
              photoPort={photo?.port}
              onBack={() => onGoToStep(stepIndex - 1)}
            />
          )
          : null}
      </div>
      <StepFooterNavigation
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        nextTitle={nextTitle}
        onGoToStep={onGoToStep}
      />
    </>
  );
}
