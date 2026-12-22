import { APP_BRAND_LABEL, ARIA_ROLE, UI_CLASS } from "../constants/ui.ts";
import { isPresent } from "../guards.ts";
import { useStrings } from "./locale-context.ts";
import { LocaleSwitcher } from "./locale-switcher.tsx";
import { isCompletedStep, isCurrentStep } from "./wizard-progress.ts";
import type { UiStrings } from "../types/locale.ts";
import type { PrimitiveChildrenProps } from "../types/ui/primitives.ts";
import type {
  AppTopbarProps,
  ProgressSegmentProps,
  TopbarProgressProps,
  TopbarStepTextProps,
  WizardProgressProps,
} from "../types/ui/wizard.ts";

function progressPercent(stepIndex: number, totalSteps: number): number {
  return Math.round(((stepIndex + 1) / totalSteps) * 100);
}

function stepIndices(totalSteps: number): number[] {
  return Array.from({ length: totalSteps }, (_, index) => index);
}

function progressSegmentStateClass(
  index: number,
  stepIndex: number,
): string {
  if (isCompletedStep(index, stepIndex)) {
    return UI_CLASS.progressSegmentComplete;
  }
  if (isCurrentStep(index, stepIndex)) return UI_CLASS.progressSegmentCurrent;
  return UI_CLASS.progressSegmentUpcoming;
}

function progressSegmentClass(index: number, stepIndex: number): string {
  return `${UI_CLASS.progressSegment} ${
    progressSegmentStateClass(index, stepIndex)
  }`;
}

function ProgressSegment({ index, stepIndex }: ProgressSegmentProps) {
  return <span class={progressSegmentClass(index, stepIndex)} />;
}

function TopbarProgress({ step }: TopbarProgressProps) {
  const strings = useStrings();
  if (!isPresent(step)) return null;
  const percent = progressPercent(step.stepIndex, step.totalSteps);
  const stepText = strings.wizard.stepCountText(
    step.stepIndex,
    step.totalSteps,
  );
  const indices = stepIndices(step.totalSteps);
  return (
    <div
      class="topbar-progress"
      role={ARIA_ROLE.progressbar}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={stepText}
      aria-label={strings.wizard.progressLabel}
    >
      <span class={UI_CLASS.progressSegments} aria-hidden="true">
        {indices.map((index) => (
          <ProgressSegment
            key={index}
            index={index}
            stepIndex={step.stepIndex}
          />
        ))}
      </span>
    </div>
  );
}

function wizardStepOf(
  props: AppTopbarProps,
): WizardProgressProps | null {
  if (!isPresent(props.stepIndex) || !isPresent(props.totalSteps)) return null;
  return { stepIndex: props.stepIndex, totalSteps: props.totalSteps };
}

function topbarStepText(
  step: WizardProgressProps | null,
  strings: UiStrings,
): string | null {
  return isPresent(step)
    ? strings.wizard.stepCountText(step.stepIndex, step.totalSteps)
    : null;
}

function TopbarLeading({ children }: PrimitiveChildrenProps) {
  if (!isPresent(children)) return null;
  return <>{children}</>;
}

function TopbarStepText({ text }: TopbarStepTextProps) {
  if (!isPresent(text)) return null;
  return (
    <>
      <span class="app-topbar__divider" aria-hidden="true" />
      <span class="app-topbar__step">{text}</span>
    </>
  );
}

export function AppTopbar(props: AppTopbarProps) {
  const strings = useStrings();
  const step = wizardStepOf(props);
  const stepText = topbarStepText(step, strings);
  return (
    <header class="app-topbar">
      <TopbarLeading>{props.leading}</TopbarLeading>
      <div class="app-topbar__brand">
        <span class="app-topbar__name">{APP_BRAND_LABEL}</span>
        <TopbarStepText text={stepText} />
      </div>
      <div class="app-topbar__actions">
        <LocaleSwitcher />
        {props.children}
      </div>
      <TopbarProgress step={step} />
    </header>
  );
}
