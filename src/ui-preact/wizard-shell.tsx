import type { WizardShellProps } from "../types/ui/wizard.ts";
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
    photo,
    preview,
    exportServices,
    finish,
    onAnswer,
    onGoToStep,
  }: WizardShellProps,
) {
  return (
    <div class="shell">
      <StepRail steps={steps} stepIndex={stepIndex} onGoToStep={onGoToStep} />
      <WizardStep
        step={step}
        stepIndex={stepIndex}
        totalSteps={steps.length}
        answers={answers}
        concept={concept}
        showRequiredErrors={showRequiredErrors}
        photo={photo}
        preview={preview}
        exportServices={exportServices}
        finish={finish}
        onAnswer={onAnswer}
        onGoToStep={onGoToStep}
      />
    </div>
  );
}
