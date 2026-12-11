import { ARROW_FORWARD_ICON_PATH, MENU_ICON_PATH } from "../constants/icons.ts";
import { useEffect, useRef } from "preact/hooks";
import { WEBKIT_TABINDEX } from "../constants/fields.ts";
import {
  PREVIEW_RAIL_ID,
  PREVIEW_RAIL_TOGGLE_LABEL,
} from "../constants/preview.ts";
import { BUTTON_TYPE, UI_CLASS } from "../constants/ui.ts";
import { cssClassSelector } from "../css-selectors.ts";
import {
  nextStepText,
  STEP_DRAWER_ID,
  WIZARD_COPY,
} from "../constants/wizard.ts";
import { isPresent } from "../guards.ts";
import type {
  PreviewToggleProps,
  StepDrawerToggleProps,
  StepRailProps,
  WizardNavigationProps,
} from "../types/ui/wizard.ts";
import { CvText } from "./cv-text.tsx";
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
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

export function StepRail({ steps, stepIndex, onGoToStep }: StepRailProps) {
  const navRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    scrollCurrentIntoView(navRef.current);
  }, [stepIndex]);
  return (
    <nav aria-label={WIZARD_COPY.stepsLabel} ref={navRef}>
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
                <span class="rail-step__title">
                  <CvText text={step.title} />
                </span>
                {current
                  ? <span class="rail-step__dot" aria-hidden="true" />
                  : null}
              </TextButton>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function PreviewToggle(
  { open, onToggle, buttonRef }: PreviewToggleProps,
) {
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
      {PREVIEW_RAIL_TOGGLE_LABEL}
    </button>
  );
}

export function StepDrawerToggle(
  { open, onToggle, buttonRef }: StepDrawerToggleProps,
) {
  return (
    <button
      type={BUTTON_TYPE.button}
      tabindex={WEBKIT_TABINDEX}
      class="text-button drawer-toggle"
      aria-expanded={open}
      aria-controls={STEP_DRAWER_ID}
      aria-label={WIZARD_COPY.drawerLabel}
      ref={buttonRef}
      onClick={onToggle}
    >
      <Icon path={MENU_ICON_PATH} size={18} />
    </button>
  );
}

function isFinalStep(stepIndex: number, totalSteps: number): boolean {
  return stepIndex === totalSteps - 1;
}

function beforeFinalStep(stepIndex: number, totalSteps: number): boolean {
  return stepIndex === totalSteps - 2;
}

function nextLabel(
  stepIndex: number,
  totalSteps: number,
  nextTitle: string | undefined,
): string {
  if (beforeFinalStep(stepIndex, totalSteps)) return WIZARD_COPY.previewLabel;
  return isPresent(nextTitle) ? nextStepText(nextTitle) : WIZARD_COPY.nextLabel;
}

function StepNavActions(
  { stepIndex, totalSteps, nextTitle, onGoToStep }: WizardNavigationProps,
) {
  const nextText = nextLabel(stepIndex, totalSteps, nextTitle);
  return (
    <>
      <TextButton
        label={WIZARD_COPY.previousLabel}
        disabled={stepIndex === 0}
        onClick={() => onGoToStep(stepIndex - 1)}
      />
      <FilledButton
        label={nextText}
        onClick={() => onGoToStep(stepIndex + 1)}
      >
        <span>
          <CvText text={nextText} />
        </span>
        <Icon path={ARROW_FORWARD_ICON_PATH} size={16} />
      </FilledButton>
    </>
  );
}

export function WizardNavigation(props: WizardNavigationProps) {
  if (isFinalStep(props.stepIndex, props.totalSteps)) return null;
  return (
    <div class="topbar-nav">
      <StepNavActions {...props} />
    </div>
  );
}

export function StepFooterNavigation(props: WizardNavigationProps) {
  if (isFinalStep(props.stepIndex, props.totalSteps)) return null;
  return (
    <nav class="step-footer" aria-label={WIZARD_COPY.footerNavLabel}>
      <StepNavActions {...props} />
    </nav>
  );
}
