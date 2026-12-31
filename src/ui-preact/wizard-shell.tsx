import {
  ARROW_BACK_ICON_PATH,
  CLOSE_ICON_PATH,
  PALETTE_ICON_PATH,
} from "../constants/icons.ts";
import {
  BUTTON_CLASS,
  BUTTON_TYPE,
  SHELL_NARROW_QUERY,
  UI_CLASS,
} from "../constants/ui.ts";
import { WEBKIT_TABINDEX } from "../constants/fields.ts";
import { PREVIEW_RAIL_WIDE_QUERY } from "../constants/preview.ts";
import { STEP_DRAWER_ID } from "../constants/wizard.ts";
import { hasContent, hasMessage, isEmpty, isPresent } from "../guards.ts";
import type { ResolvedStep } from "../types/questions.ts";
import type { PreviewServices } from "../types/ui/preview.ts";
import type {
  DrawerHeadProps,
  DrawerScrimProps,
  PreviewToggleGateProps,
  ShellMainContentProps,
  ShellPreviewRailProps,
  ShellSidebarProps,
  ShellTopbarProps,
  SidebarBackToStartProps,
  SidebarFootProps,
  SidebarSiteLinkProps,
  SidebarStorageProps,
  WizardShellProps,
} from "../types/ui/wizard.ts";
import type {
  SidebarTemplateButtonProps,
  TemplatePageState,
  TemplateSetting,
} from "../types/ui/template.ts";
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
import { NarrowScreen } from "./primitives/screen.tsx";
import { TemplatePage } from "./template-page.tsx";
import { useTemplatePage } from "./use-template-page.ts";
import { StorageControl } from "./storage-control.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { useMediaQuery } from "./use-media-query.ts";
import { usePreviewPanel } from "./use-preview-panel.ts";
import { useStepDrawer } from "./use-step-drawer.ts";
import { WizardStep } from "./wizard-step.tsx";
import { SidebarShortcuts } from "./sidebar-shortcuts.tsx";
import { FinishStep } from "./finish-step.tsx";
import { clickFirstMatch, withValue } from "./dom-events.ts";
import { groupQuestionCanAdd } from "./fields/group-shape.ts";
import { speechSupported } from "./speech.ts";
import { useShortcuts } from "./use-shortcuts.ts";
import { isFinalStep, isFirstStep } from "./wizard-progress.ts";
import type { FinishStepInput } from "../types/ui/finish.ts";

function sidebarClass(drawerOpen: boolean): string {
  return drawerOpen ? "app-sidebar app-sidebar--drawer-open" : "app-sidebar";
}

function stepHasQuestions(step: ResolvedStep): boolean {
  return hasContent(step.questions);
}

function finishStepInput(
  step: ResolvedStep,
  stepIndex: number,
  totalSteps: number,
  concept: WizardShellProps["concept"],
  preview: WizardShellProps["preview"],
): FinishStepInput | null {
  if (!isFinalStep(stepIndex, totalSteps)) return null;
  if (!isEmpty(step.questions)) return null;
  if (!isPresent(concept)) return null;
  if (!isPresent(preview)) return null;
  return { concept, preview };
}

function availableRailPreview(
  step: ResolvedStep,
  preview: PreviewServices | undefined,
): PreviewServices | null {
  if (!stepHasQuestions(step)) return null;
  return isPresent(preview) ? preview : null;
}

function DrawerScrim({ open, onClose }: DrawerScrimProps) {
  if (!open) return null;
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

function SidebarTemplateButton(
  { template, open, onOpen }: SidebarTemplateButtonProps,
) {
  const strings = useStrings();
  if (!isPresent(template)) return null;
  const templateName = strings.template.names[template.current];
  return (
    <TextButton
      className="sidebar-template__button"
      iconPath={PALETTE_ICON_PATH}
      iconSize={17}
      label={strings.template.openLabel}
      currentPage={open}
      onClick={onOpen}
    >
      <span class="sidebar-template__label">{strings.template.openLabel}</span>
      <span class="sidebar-template__name">{templateName}</span>
    </TextButton>
  );
}

function SidebarStorage({ storage }: SidebarStorageProps) {
  if (!isPresent(storage)) return null;
  return <StorageControl {...storage} />;
}

function SidebarBackToStart(
  { backToStart, concept, exportServices }: SidebarBackToStartProps,
) {
  if (!isPresent(backToStart)) return null;
  return (
    <BackToStart
      needsConfirmation={backToStart.needsConfirmation}
      onExit={backToStart.onExit}
      concept={concept}
      exportServices={exportServices}
    />
  );
}

function SidebarSiteLink({ href }: SidebarSiteLinkProps) {
  const strings = useStrings();
  if (!isPresent(href)) return null;
  return (
    <a class={BUTTON_CLASS.text} href={href}>
      <Icon path={ARROW_BACK_ICON_PATH} size={17} />
      {strings.common.siteLink}
    </a>
  );
}

function SidebarFoot(props: SidebarFootProps) {
  return (
    <div class="app-sidebar__foot">
      <SidebarTemplateButton
        template={props.template}
        open={props.templatePage.open}
        onOpen={props.onOpenTemplatePage}
      />
      <SidebarStorage storage={props.storage} />
      <SidebarShortcuts onOpen={props.onOpenShortcuts} />
      <SidebarBackToStart
        backToStart={props.backToStart}
        concept={props.concept}
        exportServices={props.exportServices}
      />
      <SidebarSiteLink href={props.siteHref} />
    </div>
  );
}

function PreviewToggleGate(
  { show, open, onToggle, buttonRef }: PreviewToggleGateProps,
) {
  if (!show) return null;
  return (
    <PreviewToggle
      open={open}
      onToggle={onToggle}
      buttonRef={buttonRef}
    />
  );
}

function ShellTopbar(
  {
    stepIndex,
    totalSteps,
    storageLabel,
    nextTitle,
    exportServices,
    exportRun,
    drawer,
    previewPanel,
    onGoToStep,
  }: ShellTopbarProps,
) {
  const workspace = {
    previewOpen: previewPanel.open,
    storageLabel,
  };
  const goToStepAndCloseDrawer = (targetStep: number) => {
    drawer.close();
    onGoToStep(targetStep);
  };
  return (
    <AppTopbar
      step={{ stepIndex, totalSteps }}
      workspace={workspace}
      leading={
        <StepDrawerToggle
          open={drawer.open}
          onToggle={drawer.toggle}
          buttonRef={drawer.toggleRef}
        />
      }
    >
      <PreviewToggleGate
        show={previewPanel.showToggle}
        open={previewPanel.open}
        onToggle={previewPanel.toggle}
        buttonRef={previewPanel.toggleRef}
      />
      <WizardNavigation
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        nextTitle={nextTitle}
        exportServices={exportServices}
        exportRun={exportRun}
        onGoToStep={goToStepAndCloseDrawer}
      />
    </AppTopbar>
  );
}

function ShellSidebar(
  {
    steps,
    stepIndex,
    answers,
    drawer,
    onOpenShortcuts,
    template,
    templatePage,
    storage,
    backToStart,
    siteHref,
    concept,
    exportServices,
  }: ShellSidebarProps,
) {
  return (
    <>
      <DrawerScrim open={drawer.open} onClose={drawer.close} />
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
          answers={answers}
          onGoToStep={drawer.goToStepAndClose}
        />
        <SidebarFoot
          template={template}
          templatePage={templatePage}
          onOpenTemplatePage={closeDrawerThen(drawer.close, templatePage.show)}
          onOpenShortcuts={onOpenShortcuts}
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

function closeDrawerThen(
  closeDrawer: () => void,
  action: () => void,
): () => void {
  return function handleCloseDrawerThen() {
    closeDrawer();
    action();
  };
}

function closeTemplatePageThen(
  closeTemplatePage: () => void,
  onGoToStep: (stepIndex: number) => void,
): (stepIndex: number) => void {
  return function handleGoToStep(stepIndex: number) {
    closeTemplatePage();
    onGoToStep(stepIndex);
  };
}

function visibleTemplate(
  templatePage: TemplatePageState,
  template: TemplateSetting | undefined,
): TemplateSetting | null {
  return templatePage.open && isPresent(template) ? template : null;
}

function ShellStepContent(
  { template, templatePage, ...stepProps }: ShellMainContentProps,
) {
  const shown = visibleTemplate(templatePage, template);
  if (isPresent(shown)) {
    return <TemplatePage template={shown} onClose={templatePage.close} />;
  }
  return <WizardStep {...stepProps} />;
}

function ShellMainContent(props: ShellMainContentProps) {
  return (
    <AppMain>
      <NarrowScreen>
        <ShellStepContent {...props} />
      </NarrowScreen>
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
    panelKeyDown,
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
      panelKeyDown={panelKeyDown}
    />
  );
}

export function WizardShell(
  {
    step,
    steps,
    stepIndex,
    storageLabel,
    answers,
    concept,
    showRequiredErrors,
    backToStart,
    siteHref,
    arrivalNotice,
    photo,
    preview,
    exportServices,
    exportRun,
    finish,
    storage,
    template,
    onOpenShortcuts,
    onAnswer,
    onGoToStep,
  }: WizardShellProps,
) {
  const missingRequired = missingRequiredByStep(steps, answers);
  const nextTitle = nextStepTitle(steps, stepIndex);
  const wide = useMediaQuery(PREVIEW_RAIL_WIDE_QUERY);
  const narrow = useMediaQuery(SHELL_NARROW_QUERY);
  const finishInput = finishStepInput(
    step,
    stepIndex,
    steps.length,
    concept,
    preview,
  );
  const railPreview = isPresent(finishInput)
    ? null
    : availableRailPreview(step, preview);
  const previewPanel = usePreviewPanel({
    wide,
    available: isPresent(railPreview),
  });
  const templatePage = useTemplatePage();
  const goToStep = closeTemplatePageThen(templatePage.close, onGoToStep);
  const drawer = useStepDrawer({ narrow, onGoToStep: goToStep });
  const goToPreviousStep = withValue(stepIndex - 1, goToStep);

  useShortcuts(
    {
      nextStep: () => goToStep(stepIndex + 1),
      previousStep: goToPreviousStep,
      addItem: clickFirstMatch(`.${UI_CLASS.groupAdd}`),
      previewToggle: previewPanel.toggle,
      listen: clickFirstMatch(`.${UI_CLASS.listenButton}`),
      help: onOpenShortcuts,
    },
    {
      canGoNext: !isFinalStep(stepIndex, steps.length),
      canGoPrevious: !isFirstStep(stepIndex),
      canAddItem: step.questions.some((question) =>
        groupQuestionCanAdd(question, answers)
      ),
      canPreviewToggle: previewPanel.showToggle,
      canListen: speechSupported() && hasMessage(step.intro),
    },
  );

  return (
    <AppFrame>
      <ShellTopbar
        stepIndex={stepIndex}
        totalSteps={steps.length}
        storageLabel={storageLabel}
        nextTitle={nextTitle}
        exportServices={exportServices}
        exportRun={exportRun}
        drawer={drawer}
        previewPanel={previewPanel}
        onGoToStep={goToStep}
      />
      <AppBody>
        <ShellSidebar
          steps={steps}
          stepIndex={stepIndex}
          answers={answers}
          drawer={drawer}
          onOpenShortcuts={onOpenShortcuts}
          template={template}
          templatePage={templatePage}
          storage={storage}
          backToStart={backToStart}
          siteHref={siteHref}
          concept={concept}
          exportServices={exportServices}
        />
        {isPresent(finishInput)
          ? (
            <AppMain>
              <FinishStep
                concept={finishInput.concept}
                preview={finishInput.preview}
                exportServices={exportServices}
                exportRun={exportRun}
                finish={finish}
                photoPort={photo?.port}
                stepCount={steps.length}
                onBack={goToPreviousStep}
              />
            </AppMain>
          )
          : (
            <>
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
                exportRun={exportRun}
                finish={finish}
                template={template}
                templatePage={templatePage}
                onAnswer={onAnswer}
                onGoToStep={goToStep}
              />
              <ShellPreviewRail
                concept={concept}
                preview={railPreview}
                open={previewPanel.open}
                wide={wide}
                panelRef={previewPanel.panelRef}
                closeRef={previewPanel.closeRef}
                onRequestClose={previewPanel.close}
                panelKeyDown={previewPanel.panelKeyDown}
              />
            </>
          )}
      </AppBody>
    </AppFrame>
  );
}
