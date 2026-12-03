import { useEffect } from "preact/hooks";
import { isAnswerFilled } from "../application/answer-validation.ts";
import { APP_EYEBROW, UNMIGRATED_FIELD_NOTICE } from "../constants/fields.ts";
import { APP_NAME } from "../constants/app.ts";
import type {
  QuestionCardProps,
  StepHeaderProps,
  WizardStepProps,
} from "../types/ui/wizard.ts";
import { AnswerField, isAnswerFieldType } from "./fields/answer-field.tsx";
import { FieldCard } from "./fields/field-card.tsx";

function answerValue(
  answers: Record<string, unknown>,
  qid: string,
): unknown {
  return answers[qid];
}

function QuestionCard({ question, answers, onAnswer }: QuestionCardProps) {
  const value = answerValue(answers, question.qid);
  const filled = isAnswerFilled(question, value);
  return (
    <FieldCard question={question} filled={filled}>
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
  useEffect(() => {
    document.title = `${title} — ${APP_NAME}`;
  }, [title]);
  return (
    <header class="app-header">
      <div>
        <p class="eyebrow">{APP_EYEBROW}</p>
        <h1 class="screen-title" tabindex={-1}>{title}</h1>
        {intro ? <p class="screen-subtitle">{intro}</p> : null}
      </div>
    </header>
  );
}

export function WizardStep({ step, answers, onAnswer }: WizardStepProps) {
  return (
    <div class="content">
      <StepHeader title={step.title} intro={step.intro} />
      <div class="cards">
        {step.questions.map((question) => (
          <QuestionCard
            key={question.qid}
            question={question}
            answers={answers}
            onAnswer={onAnswer}
          />
        ))}
      </div>
    </div>
  );
}
