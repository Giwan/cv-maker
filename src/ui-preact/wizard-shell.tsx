import { useEffect, useRef, useState } from "preact/hooks";
import { APP_MAIN_ID } from "../constants/ui.ts";
import { PREVIEW_RAIL_WIDE_QUERY } from "../constants/preview.ts";
import { hasContent, isPresent } from "../guards.ts";
import type { WizardShellProps } from "../types/ui/wizard.ts";
import { AppTopbar } from "./app-topbar.tsx";
import { BackToStart } from "./back-to-start.tsx";
import { LivePreviewRail } from "./live-preview-rail.tsx";
import { missingRequiredByStep } from "./missing-required.ts";
import { PreviewToggle, StepRail, WizardNavigation } from "./wizard-chrome.tsx";
import { useMediaQuery } from "./use-media-query.ts";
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
  const wide = useMediaQuery(PREVIEW_RAIL_WIDE_QUERY);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [hiddenOnWide, setHiddenOnWide] = useState(false);
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const railPreview = hasContent(step.questions) && isPresent(preview)
    ? preview
    : null;
  const railVisible = isPresent(railPreview) &&
    (wide ? !hiddenOnWide : overlayOpen);
  const toggleVisible = isPresent(railPreview) && (!wide || hiddenOnWide);

  useEffect(() => {
    if (!isPresent(railPreview)) setOverlayOpen(false);
  }, [railPreview]);

  const wasVisibleRef = useRef(railVisible);
  useEffect(() => {
    const wasVisible = wasVisibleRef.current;
    wasVisibleRef.current = railVisible;
    if (wasVisible && !railVisible) toggleRef.current?.focus();
  }, [railVisible]);

  const togglePreview = () => {
    if (wide) setHiddenOnWide((hidden) => !hidden);
    else setOverlayOpen((open) => !open);
  };
  const closePreview = () => {
    if (wide) setHiddenOnWide(true);
    else setOverlayOpen(false);
  };

  return (
    <div class="app-frame">
      <AppTopbar stepIndex={stepIndex} totalSteps={steps.length}>
        {toggleVisible
          ? (
            <PreviewToggle
              open={railVisible}
              onToggle={togglePreview}
              buttonRef={toggleRef}
            />
          )
          : null}
        <WizardNavigation
          stepIndex={stepIndex}
          totalSteps={steps.length}
          nextTitle={steps[stepIndex + 1]?.title}
          onGoToStep={onGoToStep}
        />
      </AppTopbar>
      <div class="app-body">
        <aside class="app-sidebar">
          <StepRail
            steps={steps}
            stepIndex={stepIndex}
            onGoToStep={onGoToStep}
          />
          {isPresent(backToStart)
            ? (
              <div class="app-sidebar__foot">
                <BackToStart
                  needsConfirmation={backToStart.needsConfirmation}
                  onExit={backToStart.onExit}
                  concept={concept}
                  exportServices={exportServices}
                />
              </div>
            )
            : null}
        </aside>
        <main class="app-main" id={APP_MAIN_ID}>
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
        </main>
        {isPresent(railPreview)
          ? (
            <LivePreviewRail
              concept={concept}
              preview={railPreview}
              open={railVisible}
              onRequestClose={closePreview}
            />
          )
          : null}
      </div>
    </div>
  );
}
