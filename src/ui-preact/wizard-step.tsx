import { useEffect, useRef } from "preact/hooks";
import { isAnswerFilled } from "../application/answer-validation.ts";
import {
  hasMissingRequiredQuestions,
  isRequiredQuestion,
} from "../application/step-validation.ts";
import { APP_NAME } from "../constants/app.ts";
import { APP_EYEBROW, UNMIGRATED_FIELD_NOTICE } from "../constants/fields.ts";
import { WIZARD_COPY } from "../constants/wizard.ts";
import { isEmpty } from "../guards.ts";
import type {
  QuestionCardProps,
  StepHeaderProps,
  WizardStepProps,
} from "../types/ui/wizard.ts";
import { AnswerField, isAnswerFieldType } from "./fields/answer-field.tsx";
import { FieldCard } from "./fields/field-card.tsx";
import { WizardNavigation, WizardProgress } from "./wizard-chrome.tsx";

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
  { question, answers, showRequiredErrors, onAnswer }: QuestionCardProps,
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
            onAnswer={onAnswer}
          />
        )
        : <p class="card-help">{UNMIGRATED_FIELD_NOTICE}</p>}
    </FieldCard>
  );
}

function StepHeader({ title, intro }: StepHeaderProps) {
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  useEffect(() => {
    document.title = `${title} — ${APP_NAME}`;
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

function EmptyStepNotice() {
  return (
    <div class="card card--full">
      <p class="card-help">{WIZARD_COPY.pendingPreviewNotice}</p>
    </div>
  );
}

export function WizardStep(
  {
    step,
    stepIndex,
    totalSteps,
    answers,
    showRequiredErrors,
    onAnswer,
    onGoToStep,
  }: WizardStepProps,
) {
  const validationVisible = showRequiredErrors &&
    hasMissingRequiredQuestions(step, answers);
  return (
    <div class="content">
      <StepHeader title={step.title} intro={step.intro} />
      <WizardProgress stepIndex={stepIndex} totalSteps={totalSteps} />
      {validationVisible
        ? (
          <p class="field-error" role="alert">
            {WIZARD_COPY.requiredStepNotice}
          </p>
        )
        : null}
      <div class="cards">
        {step.questions.map((question) => (
          <QuestionCard
            key={question.qid}
            question={question}
            answers={answers}
            showRequiredErrors={validationVisible}
            onAnswer={onAnswer}
          />
        ))}
        {isEmpty(step.questions) ? <EmptyStepNotice /> : null}
      </div>
      <WizardNavigation
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        onGoToStep={onGoToStep}
      />
    </div>
  );
}
