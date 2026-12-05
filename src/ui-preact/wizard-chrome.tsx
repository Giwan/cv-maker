import { stepCountText, WIZARD_COPY } from "../constants/wizard.ts";
import type {
  StepRailProps,
  WizardNavigationProps,
  WizardProgressProps,
} from "../types/ui/wizard.ts";
import { TextButton } from "./primitives/text-button.tsx";

function railClass(current: boolean): string {
  return current ? "rail-step rail-step--current" : "rail-step";
}

function progressPercent(stepIndex: number, totalSteps: number): number {
  return Math.round(((stepIndex + 1) / totalSteps) * 100);
}

export function StepRail({ steps, stepIndex, onGoToStep }: StepRailProps) {
  return (
    <nav aria-label={WIZARD_COPY.stepsLabel}>
      <ol class="step-rail">
        {steps.map((step, index) => {
          const current = index === stepIndex;
          return (
            <li key={step.id}>
              <TextButton
                className={railClass(current)}
                label={step.title}
                current={current}
                onClick={() => onGoToStep(index)}
              >
                <span class="rail-step__number" aria-hidden="true">
                  {String(index + 1)}
                </span>
                <span class="rail-step__title">{step.title}</span>
              </TextButton>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function WizardProgress(
  { stepIndex, totalSteps }: WizardProgressProps,
) {
  const percent = progressPercent(stepIndex, totalSteps);
  const stepText = stepCountText(stepIndex, totalSteps);
  return (
    <div class="progress-wrap">
      <div
        class="progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={stepText}
        aria-label={WIZARD_COPY.progressLabel}
      >
        <div class="progress-bar" style={{ width: `${percent}%` }} />
      </div>
      <p class="step-count">{stepText}</p>
    </div>
  );
}

function isFinalStep(stepIndex: number, totalSteps: number): boolean {
  return stepIndex === totalSteps - 1;
}

function beforeFinalStep(stepIndex: number, totalSteps: number): boolean {
  return stepIndex === totalSteps - 2;
}

function nextLabel(stepIndex: number, totalSteps: number): string {
  return beforeFinalStep(stepIndex, totalSteps)
    ? WIZARD_COPY.previewLabel
    : WIZARD_COPY.nextLabel;
}

export function WizardNavigation(
  { stepIndex, totalSteps, onGoToStep }: WizardNavigationProps,
) {
  if (isFinalStep(stepIndex, totalSteps)) return null;
  return (
    <div class="wizard-nav">
      <TextButton
        label={WIZARD_COPY.previousLabel}
        disabled={stepIndex === 0}
        onClick={() => onGoToStep(stepIndex - 1)}
      />
      <TextButton
        className="filled-button"
        label={nextLabel(stepIndex, totalSteps)}
        onClick={() => onGoToStep(stepIndex + 1)}
      />
    </div>
  );
}
