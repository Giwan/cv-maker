import { CLOSE_ICON_PATH } from "../constants/icons.ts";
import {
  BUTTON_CLASS,
  BUTTON_TYPE,
  SHELL_NARROW_QUERY,
} from "../constants/ui.ts";
import { WEBKIT_TABINDEX } from "../constants/fields.ts";
import { PREVIEW_RAIL_WIDE_QUERY } from "../constants/preview.ts";
import { STEP_DRAWER_ID } from "../constants/wizard.ts";
import { hasContent, isPresent } from "../guards.ts";
import type { ResolvedStep } from "../types/questions.ts";
import type { PreviewServices } from "../types/ui/preview.ts";
import type {
  DrawerHeadProps,
  DrawerScrimProps,
  ShellPreviewRailProps,
  ShellSidebarProps,
  ShellTopbarProps,
  SidebarFootProps,
  WizardShellProps,
  WizardStepProps,
} from "../types/ui/wizard.ts";
import { AppTopbar } from "./app-topbar.tsx";
import { useStrings } from "./locale-context.ts";
import { BackToStart } from "./back-to-start.tsx";
import { LivePreviewRail } from "./live-preview-rail.tsx";
import { missingRequiredByStep } from "./missing-required.ts";
import {
  PreviewToggle,
  StepDrawerToggle,
  StepRail,
  WizardNavigation,
} from "./wizard-chrome.tsx";
import { Icon } from "./primitives/icon.tsx";
import { AppBody, AppFrame, AppMain } from "./primitives/layout.tsx";
import { StorageControl } from "./storage-control.tsx";
import { useMediaQuery } from "./use-media-query.ts";
import { usePreviewPanel } from "./use-preview-panel.ts";
import { useStepDrawer } from "./use-step-drawer.ts";
import { WizardStep } from "./wizard-step.tsx";

function sidebarClass(drawerOpen: boolean): string {
  return drawerOpen ? "app-sidebar app-sidebar--drawer-open" : "app-sidebar";
}

function stepHasQuestions(step: ResolvedStep): boolean {
  return hasContent(step.questions);
}

function availableRailPreview(
  step: ResolvedStep,
  preview: PreviewServices | undefined,
): PreviewServices | null {
  if (!stepHasQuestions(step)) return null;
  return isPresent(preview) ? preview : null;
}

function DrawerScrim({ onClose }: DrawerScrimProps) {
  return <div class="drawer-scrim" aria-hidden="true" onClick={onClose} />;
}

function DrawerHead({ closeRef, onClose }: DrawerHeadProps) {
  const strings = useStrings();
  return (
    <div class="app-sidebar__drawer-head">
      <button
        type={BUTTON_TYPE.button}
        tabindex={WEBKIT_TABINDEX}
        class="text-button app-sidebar__close"
        aria-label={strings.wizard.drawerCloseLabel}
        ref={closeRef}
        onClick={onClose}
      >
        <Icon path={CLOSE_ICON_PATH} size={18} />
      </button>
    </div>
  );
}

function hasSidebarFooterContent(props: SidebarFootProps): boolean {
  return isPresent(props.storage) || isPresent(props.backToStart) ||
    isPresent(props.siteHref);
}

function SidebarFoot(props: SidebarFootProps) {
  const strings = useStrings();
  if (!hasSidebarFooterContent(props)) return null;
  const { storage, backToStart, siteHref, concept, exportServices } = props;
  return (
    <div class="app-sidebar__foot">
      {isPresent(storage) ? <StorageControl {...storage} /> : null}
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
      {isPresent(siteHref)
        ? (
          <a class={BUTTON_CLASS.text} href={siteHref}>
            {strings.common.siteLink}
          </a>
        )
        : null}
    </div>
  );
}

function ShellTopbar(
  {
    stepIndex,
    totalSteps,
    nextTitle,
    drawer,
    previewPanel,
    onGoToStep,
  }: ShellTopbarProps,
) {
  const goToStepAndCloseDrawer = (targetStep: number) => {
    drawer.close();
    onGoToStep(targetStep);
  };
  return (
    <AppTopbar
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      leading={
        <StepDrawerToggle
          open={drawer.open}
          onToggle={drawer.toggle}
          buttonRef={drawer.toggleRef}
        />
      }
    >
      {previewPanel.showToggle
        ? (
          <PreviewToggle
            open={previewPanel.open}
            onToggle={previewPanel.toggle}
            buttonRef={previewPanel.toggleRef}
          />
        )
        : null}
      <WizardNavigation
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        nextTitle={nextTitle}
        onGoToStep={goToStepAndCloseDrawer}
      />
    </AppTopbar>
  );
}

function ShellSidebar(
  {
    steps,
    stepIndex,
    drawer,
    storage,
    backToStart,
    siteHref,
    concept,
    exportServices,
  }: ShellSidebarProps,
) {
  return (
    <>
      {drawer.open ? <DrawerScrim onClose={drawer.close} /> : null}
      <aside
        class={sidebarClass(drawer.open)}
        id={STEP_DRAWER_ID}
        ref={drawer.panelRef}
        onKeyDown={drawer.panelKeyDown}
      >
        <DrawerHead closeRef={drawer.closeRef} onClose={drawer.close} />
        <StepRail
          steps={steps}
          stepIndex={stepIndex}
          onGoToStep={drawer.goToStepAndClose}
        />
        <SidebarFoot
          storage={storage}
          backToStart={backToStart}
          siteHref={siteHref}
          concept={concept}
          exportServices={exportServices}
        />
      </aside>
    </>
  );
}

function ShellMainContent(props: WizardStepProps) {
  return (
    <AppMain>
      <WizardStep {...props} />
    </AppMain>
  );
}

function nextStepTitle(
  steps: ResolvedStep[],
  stepIndex: number,
): string | undefined {
  return steps[stepIndex + 1]?.title;
}

function ShellPreviewRail(
  {
    concept,
    preview,
    open,
    wide,
    panelRef,
    closeRef,
    onRequestClose,
  }: ShellPreviewRailProps,
) {
  if (!isPresent(preview)) return null;
  return (
    <LivePreviewRail
      concept={concept}
      preview={preview}
      open={open}
      wide={wide}
      panelRef={panelRef}
      closeRef={closeRef}
      onRequestClose={onRequestClose}
    />
  );
}

export function WizardShell(
  {
    step,
    steps,
    stepIndex,
    answers,
    concept,
    showRequiredErrors,
    backToStart,
    siteHref,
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
  const nextTitle = nextStepTitle(steps, stepIndex);
  const wide = useMediaQuery(PREVIEW_RAIL_WIDE_QUERY);
  const narrow = useMediaQuery(SHELL_NARROW_QUERY);
  const railPreview = availableRailPreview(step, preview);
  const previewPanel = usePreviewPanel({
    wide,
    available: isPresent(railPreview),
  });
  const drawer = useStepDrawer({ narrow, onGoToStep });

  return (
    <AppFrame>
      <ShellTopbar
        stepIndex={stepIndex}
        totalSteps={steps.length}
        nextTitle={nextTitle}
        drawer={drawer}
        previewPanel={previewPanel}
        onGoToStep={onGoToStep}
      />
      <AppBody>
        <ShellSidebar
          steps={steps}
          stepIndex={stepIndex}
          drawer={drawer}
          storage={storage}
          backToStart={backToStart}
          siteHref={siteHref}
          concept={concept}
          exportServices={exportServices}
        />
        <ShellMainContent
          step={step}
          stepIndex={stepIndex}
          totalSteps={steps.length}
          nextTitle={nextTitle}
          answers={answers}
          concept={concept}
          showRequiredErrors={showRequiredErrors}
          missingRequired={missingRequired}
          arrivalNotice={arrivalNotice}
          photo={photo}
          preview={preview}
          exportServices={exportServices}
          finish={finish}
          onAnswer={onAnswer}
          onGoToStep={onGoToStep}
        />
        <ShellPreviewRail
          concept={concept}
          preview={railPreview}
          open={previewPanel.open}
          wide={wide}
          panelRef={previewPanel.panelRef}
          closeRef={previewPanel.closeRef}
          onRequestClose={previewPanel.close}
        />
      </AppBody>
    </AppFrame>
  );
}
