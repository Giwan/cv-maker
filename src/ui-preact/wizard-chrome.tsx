import {
  ARROW_BACK_ICON_PATH,
  ARROW_FORWARD_ICON_PATH,
  CHECK_ICON_PATH,
  EDITOR_DOWNLOAD_ICON_PATH,
  MENU_ICON_PATH,
} from "../constants/icons.ts";
import { useEffect, useRef } from "preact/hooks";
import { WEBKIT_TABINDEX } from "../constants/fields.ts";
import { PREVIEW_RAIL_ID } from "../constants/preview.ts";
import { STEP_DRAWER_ID, STEP_FILL_STATE } from "../constants/wizard.ts";
import { stepFillState } from "../application/step-validation.ts";
import { BUTTON_TYPE, UI_CLASS } from "../constants/ui.ts";
import { cssClassSelector } from "../css-selectors.ts";
import { isPresent } from "../guards.ts";
import type { UiStrings } from "../types/locale.ts";
import { withValue } from "./dom-events.ts";
import { useStrings } from "./locale-context.ts";
import { isCurrentStep, isFinalStep, isFirstStep } from "./wizard-progress.ts";
import type { StepFillState } from "../types/questions.ts";
import type {
  PreviewToggleProps,
  RailStepItemProps,
  RailStepLabelProps,
  RailStepMetaProps,
  RailStepNumberProps,
  RailStepStatusInfo,
  RailStepStatusProps,
  StepDrawerToggleProps,
  StepFooterNavigationProps,
  StepRailProps,
  WizardNavigationProps,
} from "../types/ui/wizard.ts";
import { CvText } from "./cv-text.tsx";
import { stepIconPath } from "./question-icons.ts";
import {
  Button,
  FilledButton,
  OutlinedButton,
  TextButton,
} from "./primitives/text-button.tsx";
import { Icon } from "./primitives/icon.tsx";

function railClass(current: boolean): string {
  return current
    ? `${UI_CLASS.railStep} ${UI_CLASS.railStepCurrent}`
    : UI_CLASS.railStep;
}

function scrollCurrentIntoView(nav: HTMLElement | null): void {
  const current = nav?.querySelector(
    cssClassSelector(UI_CLASS.railStepCurrent),
  );
  const scroll = (current as { scrollIntoView?: (options: unknown) => void })
    ?.scrollIntoView;
  scroll?.call(current, { block: "nearest", inline: "nearest" });
}

function railStepStatus(
  fillState: StepFillState,
  strings: UiStrings,
): RailStepStatusInfo | null {
  const labels: Record<StepFillState, string | null> = {
    [STEP_FILL_STATE.none]: null,
    [STEP_FILL_STATE.required]: strings.wizard.stepRequiredDoneLabel,
    [STEP_FILL_STATE.full]: strings.wizard.stepAllFieldsLabel,
  };
  const label = labels[fillState];
  if (!isPresent(label)) return null;
  return { iconPath: CHECK_ICON_PATH, label };
}

function railStepAriaLabel(
  title: string,
  status: RailStepStatusInfo | null,
): string | undefined {
  if (!isPresent(status)) return undefined;
  return `${title} — ${status.label}`;
}

function RailStepStatus({ status }: RailStepStatusProps) {
  if (!isPresent(status)) return null;
  return (
    <span class="rail-step__status">
      <Icon path={status.iconPath} size={16} />
    </span>
  );
}

function RailStepNumber({ index }: RailStepNumberProps) {
  return (
    <span class="rail-step__number" aria-hidden="true">
      {String(index + 1)}
    </span>
  );
}

function RailStepMeta(
  { current, index, status }: RailStepMetaProps,
) {
  if (current) return <RailStepNumber index={index} />;
  if (isPresent(status)) return <RailStepStatus status={status} />;
  return <RailStepNumber index={index} />;
}

function RailStepLabel({ step }: RailStepLabelProps) {
  return (
    <span class="rail-step__label">
      <Icon
        path={stepIconPath(step.id)}
        size={18}
        className="rail-step__icon"
      />
      <span class="rail-step__title">
        <CvText text={step.title} />
      </span>
    </span>
  );
}

function RailStepItem(
  { step, index, current, fillState, onGoToStep }: RailStepItemProps,
) {
  const strings = useStrings();
  const status = railStepStatus(fillState, strings);
  return (
    <li>
      <Button
        className={railClass(current)}
        label={step.title}
        ariaLabel={railStepAriaLabel(step.title, status)}
        current={current}
        onClick={withValue(index, onGoToStep)}
      >
        <RailStepLabel step={step} />
        <span class="rail-step__meta">
          <RailStepMeta current={current} index={index} status={status} />
        </span>
      </Button>
    </li>
  );
}

export function StepRail(
  { steps, stepIndex, answers, onGoToStep }: StepRailProps,
) {
  const strings = useStrings();
  const navRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    scrollCurrentIntoView(navRef.current);
  }, [stepIndex]);
  return (
    <nav aria-label={strings.wizard.sectionsLabel} ref={navRef}>
      <p class="step-rail__caption">
        <CvText text={strings.wizard.sectionsLabel} />
      </p>
      <ol class="step-rail">
        {steps.map((step, index) => (
          <RailStepItem
            key={step.id}
            step={step}
            index={index}
            current={isCurrentStep(index, stepIndex)}
            fillState={stepFillState(step, answers)}
            onGoToStep={onGoToStep}
          />
        ))}
      </ol>
    </nav>
  );
}

export function PreviewToggle(
  { open, onToggle, buttonRef }: PreviewToggleProps,
) {
  const strings = useStrings();
  return (
    <button
      type={BUTTON_TYPE.button}
      tabindex={WEBKIT_TABINDEX}
      class="text-button preview-toggle"
      aria-expanded={open}
      aria-controls={PREVIEW_RAIL_ID}
      ref={buttonRef}
      onClick={onToggle}
    >
      {strings.preview.railToggleLabel}
    </button>
  );
}

export function StepDrawerToggle(
  { open, onToggle, buttonRef }: StepDrawerToggleProps,
) {
  const strings = useStrings();
  return (
    <button
      type={BUTTON_TYPE.button}
      tabindex={WEBKIT_TABINDEX}
      class="text-button drawer-toggle"
      aria-expanded={open}
      aria-controls={STEP_DRAWER_ID}
      aria-label={strings.wizard.drawerLabel}
      ref={buttonRef}
      onClick={onToggle}
    >
      <Icon path={MENU_ICON_PATH} size={18} />
    </button>
  );
}

function beforeFinalStep(stepIndex: number, totalSteps: number): boolean {
  return stepIndex === totalSteps - 2;
}

function nextLabel(
  strings: UiStrings,
  stepIndex: number,
  totalSteps: number,
  nextTitle: string | undefined,
): string {
  if (beforeFinalStep(stepIndex, totalSteps)) {
    return strings.wizard.previewLabel;
  }
  return isPresent(nextTitle)
    ? strings.wizard.nextStepText(nextTitle)
    : strings.wizard.nextLabel;
}

function StepNavActions(
  { stepIndex, totalSteps, nextTitle, onGoToStep }: StepFooterNavigationProps,
) {
  const strings = useStrings();
  const nextText = nextLabel(strings, stepIndex, totalSteps, nextTitle);
  return (
    <>
      <TextButton
        iconPath={ARROW_BACK_ICON_PATH}
        label={strings.wizard.previousLabel}
        disabled={isFirstStep(stepIndex)}
        onClick={withValue(stepIndex - 1, onGoToStep)}
      />
      <FilledButton
        label={nextText}
        onClick={withValue(stepIndex + 1, onGoToStep)}
      >
        <span>
          <CvText text={nextText} />
        </span>
        <Icon path={ARROW_FORWARD_ICON_PATH} size={16} />
      </FilledButton>
    </>
  );
}

function FinalStepNavActions(
  { stepIndex, exportServices, exportRun, onGoToStep }: WizardNavigationProps,
) {
  const strings = useStrings();
  return (
    <>
      <OutlinedButton
        iconPath={ARROW_BACK_ICON_PATH}
        label={strings.wizard.previousLabel}
        onClick={withValue(stepIndex - 1, onGoToStep)}
      />
      {isPresent(exportServices) && (
        <FilledButton
          iconPath={EDITOR_DOWNLOAD_ICON_PATH}
          label={strings.wizard.savePdfLabel}
          disabled={exportRun.busy}
          onClick={exportRun.startExport}
        />
      )}
    </>
  );
}

function WizardNavActions(props: WizardNavigationProps) {
  if (isFinalStep(props.stepIndex, props.totalSteps)) {
    return <FinalStepNavActions {...props} />;
  }
  return <StepNavActions {...props} />;
}

export function WizardNavigation(props: WizardNavigationProps) {
  return (
    <div class="topbar-nav">
      <WizardNavActions {...props} />
    </div>
  );
}

export function StepFooterNavigation(props: StepFooterNavigationProps) {
  const strings = useStrings();
  if (isFinalStep(props.stepIndex, props.totalSteps)) return null;
  return (
    <nav class="step-footer" aria-label={strings.wizard.footerNavLabel}>
      <StepNavActions {...props} />
    </nav>
  );
}
