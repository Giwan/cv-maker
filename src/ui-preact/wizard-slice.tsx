import { useState } from "preact/hooks";
import { hasMissingRequiredQuestions } from "../application/step-validation.ts";
import { PROBE_COPY } from "../constants/probe.ts";
import { assert, isPresent } from "../guards.ts";
import type { SessionSnapshot } from "../types/application.ts";
import type { Step } from "../types/questions.ts";
import type { WizardSliceProps } from "../types/ui/wizard.ts";
import { hasNameAnswer } from "./probe-state.ts";
import { useSessionSnapshot } from "./use-session-snapshot.ts";
import { WizardShell } from "./wizard-shell.tsx";

function presenceText(hasAnswer: boolean): string {
  return hasAnswer ? PROBE_COPY.yes : PROBE_COPY.no;
}

function currentStep(snapshot: SessionSnapshot): Step {
  const step = snapshot.questions.steps[snapshot.stepIndex];
  assert(isPresent(step), "De huidige wizardstap ontbreekt.");
  return step;
}

function answersOf(snapshot: SessionSnapshot): Record<string, unknown> {
  return snapshot.concept?.answers ?? {};
}

function scrollToTop(): void {
  const scroll = (globalThis as {
    scrollTo?: (options: { top: number }) => void;
  }).scrollTo;
  scroll?.({ top: 0 });
}

function addValidatedStepId(stepIds: string[], stepId: string): string[] {
  return stepIds.includes(stepId) ? stepIds : [...stepIds, stepId];
}

export function WizardSlice(
  { controller, saveNow, photo, preview, exportServices, finish }:
    WizardSliceProps,
) {
  const snapshot = useSessionSnapshot(controller);
  const [validatedStepIds, setValidatedStepIds] = useState<string[]>([]);
  const step = currentStep(snapshot);
  const answers = answersOf(snapshot);

  const goToStep = (targetIndex: number) => {
    const missingRequired = hasMissingRequiredQuestions(step, answers);
    if (targetIndex > snapshot.stepIndex && missingRequired) {
      setValidatedStepIds((current) => addValidatedStepId(current, step.id));
    }
    const previousIndex = snapshot.stepIndex;
    controller.goToStep(targetIndex);
    if (controller.snapshot().stepIndex !== previousIndex) {
      void saveNow?.();
      scrollToTop();
    }
  };

  return (
    <main>
      <WizardShell
        step={step}
        steps={snapshot.questions.steps}
        stepIndex={snapshot.stepIndex}
        answers={answers}
        concept={snapshot.concept}
        showRequiredErrors={validatedStepIds.includes(step.id)}
        photo={photo}
        preview={preview}
        exportServices={exportServices}
        finish={finish}
        onAnswer={controller.setAnswer}
        onGoToStep={goToStep}
      />
      <dl>
        <dt>{PROBE_COPY.revision}</dt>
        <dd>{snapshot.revision}</dd>
        <dt>{PROBE_COPY.answerPresent}</dt>
        <dd>{presenceText(hasNameAnswer(snapshot))}</dd>
      </dl>
    </main>
  );
}
