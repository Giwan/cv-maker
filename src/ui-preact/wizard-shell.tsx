import { isPresent } from "../guards.ts";
import type { WizardShellProps } from "../types/ui/wizard.ts";
import { BackToStart } from "./back-to-start.tsx";
import { missingRequiredByStep } from "./missing-required.ts";
import { StepRail } from "./wizard-chrome.tsx";
import { WizardStep } from "./wizard-step.tsx";

export function WizardShell(
  {
    step,
    steps,
    stepIndex,
    answers,
    concept,
    showRequiredErrors,
    backToStart,
    arrivalNotice,
    photo,
    preview,
    exportServices,
    finish,
    storage,
    onAnswer,
    onGoToStep,
  }: WizardShellProps,
) {
  const missingRequired = missingRequiredByStep(steps, answers);
  return (
    <div class="shell">
      <div>
        <StepRail steps={steps} stepIndex={stepIndex} onGoToStep={onGoToStep} />
        {isPresent(backToStart)
          ? (
            <BackToStart
              needsConfirmation={backToStart.needsConfirmation}
              onExit={backToStart.onExit}
              concept={concept}
              exportServices={exportServices}
            />
          )
          : null}
      </div>
      <WizardStep
        step={step}
        stepIndex={stepIndex}
        totalSteps={steps.length}
        answers={answers}
        concept={concept}
        showRequiredErrors={showRequiredErrors}
        missingRequired={missingRequired}
        arrivalNotice={arrivalNotice}
        photo={photo}
        preview={preview}
        exportServices={exportServices}
        finish={finish}
        storage={storage}
        onAnswer={onAnswer}
        onGoToStep={onGoToStep}
      />
    </div>
  );
}
