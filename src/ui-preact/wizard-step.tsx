import { useEffect, useRef } from "preact/hooks";
import { isAnswerFilled } from "../application/answer-validation.ts";
import {
  hasMissingRequiredQuestions,
  isRequiredQuestion,
} from "../application/step-validation.ts";
import {
  APP_EYEBROW,
  CHECK_ICON_PATH,
  UNMIGRATED_FIELD_NOTICE,
} from "../constants/fields.ts";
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
import { PreviewScreen } from "./preview-screen.tsx";
import { FieldCard } from "./fields/field-card.tsx";
import { MissingSummary } from "./missing-summary.tsx";
import { Notice } from "./notice.tsx";
import { useDocumentTitle } from "./use-document-title.ts";
import { WizardNavigation, WizardProgress } from "./wizard-chrome.tsx";
import { StorageControl } from "./storage-control.tsx";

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
        : <p class="card-help">{UNMIGRATED_FIELD_NOTICE}</p>}
    </FieldCard>
  );
}

function StepHeader({ title, intro }: StepHeaderProps) {
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  useDocumentTitle(title);
  useEffect(() => {
    titleRef.current?.focus();
  }, [title]);
  return (
    <header class="app-header">
      <div>
        <p class="eyebrow">{APP_EYEBROW}</p>
        <h1 ref={titleRef} class="screen-title" tabindex={-1}>{title}</h1>
        {intro ? <p class="screen-subtitle">{intro}</p> : null}
      </div>
    </header>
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
      <p class="card-help">{PREVIEW_UNAVAILABLE_NOTICE}</p>
    </div>
  );
}

function isFinalStep(stepIndex: number, totalSteps: number): boolean {
  return stepIndex === totalSteps - 1;
}

function ArrivalNotice({ text }: { text: string }) {
  return (
    <Notice iconPath={CHECK_ICON_PATH} ok>
      <p>{text}</p>
    </Notice>
  );
}

export function WizardStep(
  {
    step,
    stepIndex,
    totalSteps,
    answers,
    concept,
    showRequiredErrors,
    missingRequired,
    arrivalNotice,
    photo,
    preview,
    exportServices,
    finish,
    storage,
    onAnswer,
    onGoToStep,
  }: WizardStepProps,
) {
  const validationVisible = showRequiredErrors &&
    hasMissingRequiredQuestions(step, answers);
  const summaryVisible = isFinalStep(stepIndex, totalSteps) &&
    hasContent(missingRequired);
  return (
    <div class="content">
      <StepHeader title={step.title} intro={step.intro} />
      <WizardProgress stepIndex={stepIndex} totalSteps={totalSteps} />
      {isPresent(arrivalNotice) ? <ArrivalNotice text={arrivalNotice} /> : null}
      {validationVisible
        ? (
          <p class="field-error" role="alert">
            {WIZARD_COPY.requiredStepNotice}
          </p>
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
      {isPresent(storage)
        ? (
          <StorageControl
            state={storage.state}
            onRemember={storage.onRemember}
            onTemporary={storage.onTemporary}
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
      <WizardNavigation
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        onGoToStep={onGoToStep}
      />
    </div>
  );
}
