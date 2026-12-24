import { CHECK_ICON_PATH } from "../constants/icons.ts";
import { isAnswerFilled } from "../application/answer-validation.ts";
import {
  hasMissingRequiredQuestions,
  isRequiredQuestion,
} from "../application/step-validation.ts";
import { withValue } from "./dom-events.ts";
import { useStrings } from "./locale-context.ts";
import { isFinalStep } from "./wizard-progress.ts";
import {
  hasContent,
  hasMessage,
  isEmpty,
  isPresent,
  orEmpty,
} from "../guards.ts";
import type {
  ArrivalNoticeProps,
  EmptyStepContentProps,
  MissingSummaryGateProps,
  QuestionCardProps,
  RequiredStepNoticeProps,
  StepHeaderProps,
  StepIntroProps,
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
import { ListenButton } from "./listen-button.tsx";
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
  const strings = useStrings();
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
        : <CardHelp>{strings.fields.unmigratedFieldNotice}</CardHelp>}
    </FieldCard>
  );
}

function StepIntro({ title, intro }: StepIntroProps) {
  if (!hasMessage(intro)) return null;
  return (
    <ScreenSubtitle>
      <CvText text={intro} />
      <ListenButton parts={[title, intro]} />
    </ScreenSubtitle>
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
      <StepIntro title={title} intro={intro} />
    </ScreenHeader>
  );
}

function EmptyStepContent(
  {
    visible,
    concept,
    preview,
    exportServices,
    exportRun,
    finish,
    photoPort,
    onBack,
  }: EmptyStepContentProps,
) {
  const strings = useStrings();
  if (!visible) return null;
  if (isPresent(concept) && isPresent(preview)) {
    return (
      <PreviewScreen
        concept={concept}
        preview={preview}
        exportServices={exportServices}
        exportRun={exportRun}
        finish={finish}
        photoPort={photoPort}
        onBack={onBack}
      />
    );
  }
  return (
    <div class="card card--full">
      <CardHelp>{strings.preview.unavailableNotice}</CardHelp>
    </div>
  );
}

function ArrivalNotice({ text }: ArrivalNoticeProps) {
  if (!isPresent(text)) return null;
  return (
    <Notice iconPath={CHECK_ICON_PATH} ok>
      <p>
        <CvText text={text} />
      </p>
    </Notice>
  );
}

function RequiredStepNotice({ visible }: RequiredStepNoticeProps) {
  const strings = useStrings();
  if (!visible) return null;
  return <FieldError>{strings.wizard.requiredStepNotice}</FieldError>;
}

function MissingSummaryGate(
  { visible, groups, onGoToStep }: MissingSummaryGateProps,
) {
  if (!visible) return null;
  return <MissingSummary groups={orEmpty(groups)} onGoToStep={onGoToStep} />;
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
    exportRun,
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
      <ArrivalNotice text={arrivalNotice} />
      <RequiredStepNotice visible={validationVisible} />
      <MissingSummaryGate
        visible={summaryVisible}
        groups={missingRequired}
        onGoToStep={onGoToStep}
      />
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
        <EmptyStepContent
          visible={isEmpty(step.questions)}
          concept={concept}
          preview={preview}
          exportServices={exportServices}
          exportRun={exportRun}
          finish={finish}
          photoPort={photo?.port}
          onBack={withValue(stepIndex - 1, onGoToStep)}
        />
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
