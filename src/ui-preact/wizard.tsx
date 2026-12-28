import { useMemo, useState } from "preact/hooks";
import { isRememberedStorageMode } from "../application/browser-storage-predicates.ts";
import { hasMissingRequiredQuestions } from "../application/step-validation.ts";
import { isPhotoHidden } from "../application/photo-visibility.ts";
import { APP_MAIN_ID } from "../constants/ui.ts";
import { assert, hasContent, isPresent } from "../guards.ts";
import type { SessionSnapshot } from "../types/application.ts";
import type { UiStrings } from "../types/locale.ts";
import type { ResolvedStep } from "../types/questions.ts";
import type {
  BackToStartProps,
  StorageControlProps,
  WizardProps,
} from "../types/ui/wizard.ts";
import { withValue } from "./dom-events.ts";
import { canExportConcept } from "./export-freshness.ts";
import { useSessionSnapshot } from "./use-session-snapshot.ts";
import { LocaleFallbackNotice } from "./locale-fallback-notice.tsx";
import { ReadAloudProvider } from "./read-aloud-context.tsx";
import { ShortcutsDialog } from "./shortcuts-dialog.tsx";
import { templateSettingFor } from "./template-setting.ts";
import { usePdfExport } from "./use-pdf-export.ts";
import { useShortcuts } from "./use-shortcuts.ts";
import { isFinalStep, isFirstStep } from "./wizard-progress.ts";
import { WizardShell } from "./wizard-shell.tsx";
import { useStrings } from "./locale-context.ts";
import { QuickAddContext } from "./fields/quick-add-context.ts";
import { hasDefaultQuickAdd } from "./fields/quick-add-shape.ts";

function photoServicesFor(
  photo: WizardProps["photo"],
  hidden: boolean,
  onPhotoHiddenChange: (hidden: boolean) => void,
): WizardProps["photo"] {
  if (!isPresent(photo)) return undefined;
  return {
    ...photo,
    photoHidden: hidden || undefined,
    onPhotoHiddenChange,
  };
}

function currentStep(snapshot: SessionSnapshot): ResolvedStep {
  const step = snapshot.questions.steps[snapshot.stepIndex];
  assert(isPresent(step), "The current wizard step is missing.");
  return step;
}

function answersOf(snapshot: SessionSnapshot): Record<string, unknown> {
  return snapshot.concept?.answers ?? {};
}

function toolbarStorageLabel(
  persistentByDefault: boolean,
  storage: StorageControlProps | undefined,
  strings: UiStrings,
): string {
  if (persistentByDefault) return strings.storage.stateRemembered;
  if (isRememberedStorageMode(storage?.state.storageMode)) {
    return strings.storage.stateBrowserRemembered;
  }
  return strings.storage.statePdfOnly;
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
    persistentByDefault = false,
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
  const strings = useStrings();
  const snapshot = useSessionSnapshot(controller);
  const [validatedStepIds, setValidatedStepIds] = useState<string[]>([]);
  const [arrivalNotice, setArrivalNotice] = useState(initialNotice ?? null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const step = currentStep(snapshot);
  const answers = answersOf(snapshot);
  const photoHidden = isPhotoHidden(snapshot.concept);
  const photoServices = useMemo(
    () => photoServicesFor(photo, photoHidden, controller.setPhotoHidden),
    [photo, photoHidden, controller],
  );
  const exportRun = usePdfExport(snapshot.concept, exportServices);
  const totalSteps = snapshot.questions.steps.length;
  const storageLabel = toolbarStorageLabel(
    persistentByDefault,
    storage,
    strings,
  );

  const openShortcuts = withValue(true, setShortcutsOpen);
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

  useShortcuts(
    {
      nextStep: () => goToStep(snapshot.stepIndex + 1),
      previousStep: () => goToStep(snapshot.stepIndex - 1),
      saveDraft: () => void saveNow?.(),
      exportPdf: () => void exportRun.startExport(),
      help: openShortcuts,
    },
    {
      canGoNext: !isFinalStep(snapshot.stepIndex, totalSteps),
      canGoPrevious: !isFirstStep(snapshot.stepIndex),
      canSave: isPresent(saveNow),
      canExport: canExportConcept(snapshot.concept, exportServices) &&
        !exportRun.busy,
    },
  );

  return (
    <>
      <LocaleFallbackNotice snapshot={snapshot} />
      {shortcutsOpen && (
        <ShortcutsDialog onClose={withValue(false, setShortcutsOpen)} />
      )}
      <QuickAddContext.Provider
        value={hasDefaultQuickAdd(snapshot.questions.id)}
      >
        <ReadAloudProvider lang={snapshot.questionLocale}>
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
            photo={photoServices}
            preview={preview}
            exportServices={exportServices}
            exportRun={exportRun}
            finish={finish}
            storage={storage}
            storageLabel={storageLabel}
            template={templateSettingFor(
              snapshot.concept,
              controller.setTemplate,
            )}
            onOpenShortcuts={openShortcuts}
            onAnswer={controller.setAnswer}
            onGoToStep={goToStep}
          />
        </ReadAloudProvider>
      </QuickAddContext.Provider>
    </>
  );
}
