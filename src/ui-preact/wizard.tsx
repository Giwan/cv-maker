import { useState } from "preact/hooks";
import { hasMissingRequiredQuestions } from "../application/step-validation.ts";
import { APP_MAIN_ID } from "../constants/ui.ts";
import { assert, hasContent, isPresent } from "../guards.ts";
import type { SessionSnapshot } from "../types/application.ts";
import type { ResolvedStep } from "../types/questions.ts";
import type { BackToStartProps, WizardProps } from "../types/ui/wizard.ts";
import { useSessionSnapshot } from "./use-session-snapshot.ts";
import { LocaleFallbackNotice } from "./locale-fallback-notice.tsx";
import { templateSettingFor } from "./template-setting.ts";
import { WizardShell } from "./wizard-shell.tsx";

function currentStep(snapshot: SessionSnapshot): ResolvedStep {
  const step = snapshot.questions.steps[snapshot.stepIndex];
  assert(isPresent(step), "The current wizard step is missing.");
  return step;
}

function answersOf(snapshot: SessionSnapshot): Record<string, unknown> {
  return snapshot.concept?.answers ?? {};
}

function scrollToTop(): void {
  const doc = (globalThis as { document?: Document }).document;
  const main = doc?.getElementById?.(APP_MAIN_ID);
  if (isPresent(main) && isPresent(main.scrollTo)) {
    main.scrollTo({ top: 0 });
    return;
  }
  const scroll = (globalThis as {
    scrollTo?: (options: { top: number }) => void;
  }).scrollTo;
  scroll?.({ top: 0 });
}

function addValidatedStepId(stepIds: string[], stepId: string): string[] {
  return stepIds.includes(stepId) ? stepIds : [...stepIds, stepId];
}

function shouldValidateCurrentStep(
  targetIndex: number,
  currentIndex: number,
  missingRequired: boolean,
): boolean {
  return targetIndex > currentIndex && missingRequired;
}

function requiresExitConfirmation(
  needsConfirmation: boolean,
  answers: Record<string, unknown>,
): boolean {
  return needsConfirmation && hasContent(answers);
}

function exitPropsForAnswers(
  backToStart: BackToStartProps | undefined,
  answers: Record<string, unknown>,
): BackToStartProps | undefined {
  if (!isPresent(backToStart)) return undefined;
  return {
    needsConfirmation: requiresExitConfirmation(
      backToStart.needsConfirmation,
      answers,
    ),
    onExit: backToStart.onExit,
  };
}

export function Wizard(
  {
    controller,
    saveNow,
    backToStart,
    siteHref,
    arrivalNotice: initialNotice,
    photo,
    preview,
    exportServices,
    finish,
    storage,
  }: WizardProps,
) {
  const snapshot = useSessionSnapshot(controller);
  const [validatedStepIds, setValidatedStepIds] = useState<string[]>([]);
  const [arrivalNotice, setArrivalNotice] = useState(initialNotice ?? null);
  const step = currentStep(snapshot);
  const answers = answersOf(snapshot);

  const goToStep = (targetIndex: number) => {
    const missingRequired = hasMissingRequiredQuestions(step, answers);
    if (
      shouldValidateCurrentStep(
        targetIndex,
        snapshot.stepIndex,
        missingRequired,
      )
    ) {
      setValidatedStepIds((current) => addValidatedStepId(current, step.id));
    }
    const previousIndex = snapshot.stepIndex;
    controller.goToStep(targetIndex);
    if (controller.snapshot().stepIndex !== previousIndex) {
      setArrivalNotice(null);
      void saveNow?.();
      scrollToTop();
    }
  };

  return (
    <>
      <LocaleFallbackNotice snapshot={snapshot} />
      <WizardShell
        step={step}
        steps={snapshot.questions.steps}
        stepIndex={snapshot.stepIndex}
        answers={answers}
        concept={snapshot.concept}
        showRequiredErrors={validatedStepIds.includes(step.id)}
        backToStart={exitPropsForAnswers(backToStart, answers)}
        siteHref={siteHref}
        arrivalNotice={arrivalNotice}
        photo={photo}
        preview={preview}
        exportServices={exportServices}
        finish={finish}
        storage={storage}
        template={templateSettingFor(snapshot.concept, controller.setTemplate)}
        onAnswer={controller.setAnswer}
        onGoToStep={goToStep}
      />
    </>
  );
}
