import { isMemoryOnlyStorage } from "../application/browser-storage-predicates.ts";
import {
  isBrowseOnlyBrowserTabStatus,
  isConflictBrowserTabStatus,
  isReadOnlyBrowserTabStatus,
} from "../application/browser-tab-predicates.ts";
import { SCREEN } from "../constants/screens.ts";
import { hasContent, isPresent, orElse, orUndefined } from "../guards.ts";
import { publicSiteHomeHrefFromApp } from "../public-site.ts";
import type { SessionController } from "../types/application.ts";
import type {
  BrowserStorageCoordinator,
  BrowserStorageState,
} from "../types/browser-storage.ts";
import type { Locale } from "../types/locale.ts";
import type {
  PwaUpdateController,
  PwaUpdateNoticeGateProps,
} from "../types/pwa.ts";
import type { StartScreenProps } from "../types/ui/start.ts";
import type {
  SaveFailedNoticeProps,
  StorageControlProps,
  WizardProps,
} from "../types/ui/wizard.ts";
import type {
  BootErrorRouteProps,
  DoneRouteProps,
  ShutdownRouteProps,
  StartRouteProps,
  WizardAppRouterProps,
  WizardRouteProps,
} from "../types/ui/wizard-router.ts";
import { BootErrorScreen, BootLoading } from "./boot-error-screen.tsx";
import { withValue } from "./dom-events.ts";
import { DoneScreen } from "./done-screen.tsx";
import { useStrings } from "./locale-context.ts";
import { PendingImportDialog } from "./pending-import-dialog.tsx";
import { PwaUpdateNotice } from "./pwa-update-notice.tsx";
import { FieldError } from "./primitives/field-error.tsx";
import { ScreenShell } from "./screen-shell.tsx";
import { ShutdownScreen } from "./shutdown-screen.tsx";
import { StartScreen } from "./start-screen.tsx";
import { TabConflictScreen } from "./tab-conflict-screen.tsx";
import { TabTakenOverNotice } from "./tab-taken-over-notice.tsx";
import { Wizard } from "./wizard.tsx";

function conceptHasAnswers(controller: SessionController): boolean {
  return hasContent(controller.snapshot().concept?.answers);
}

function isPwaUpdateNoticeVisible(
  available: boolean,
  dismissed: boolean,
  controller: PwaUpdateController | null,
): controller is PwaUpdateController {
  return available && !dismissed && isPresent(controller);
}

function siteHrefFor(
  persistentByDefault: boolean,
  locale: Locale,
): string | undefined {
  return persistentByDefault ? undefined : publicSiteHomeHrefFromApp(locale);
}

function isWebRuntime(persistentByDefault: boolean): boolean {
  return !persistentByDefault;
}

function draftDiscarderFor(
  storage: BrowserStorageCoordinator | null,
  discard: (draftId: string) => Promise<void>,
): ((draftId: string) => Promise<void>) | undefined {
  return isPresent(storage) ? discard : undefined;
}

function storageControlsFor(
  state: BrowserStorageState | null,
  storage: BrowserStorageCoordinator | null,
): StorageControlProps | undefined {
  if (!isPresent(state)) return undefined;
  return {
    state,
    onRemember: () => storage?.chooseRemembered(),
    onTemporary: () => storage?.chooseTemporary(),
  };
}

function startScreenPropsFor(
  props: WizardAppRouterProps,
): StartScreenProps {
  const { session, locale, boot, tabOwnership, pdfImport, actions } = props;
  const status = tabOwnership.state?.status;
  return {
    storedConcept: boot.storedConcept,
    storedDrafts: boot.storedDrafts,
    readOnly: isBrowseOnlyBrowserTabStatus(status),
    siteHref: siteHrefFor(session.persistentByDefault, locale),
    webRuntime: isWebRuntime(session.persistentByDefault),
    stepCount: session.controller.snapshot().questions.steps.length,
    onNew: actions.startFresh,
    onResume: actions.resumeStored,
    onDiscardDraft: draftDiscarderFor(
      session.browserStorage,
      actions.discardStoredDraft,
    ),
    onTakeOver: tabOwnership.takeOver,
    onOpenPdf: pdfImport.openPdf,
  };
}

function wizardPropsFor(props: WizardAppRouterProps): WizardProps {
  const { session, locale, boot, actions, entryNotice } = props;
  return {
    controller: session.controller,
    persistentByDefault: session.persistentByDefault,
    saveNow: session.saveCoordinator?.saveNow,
    backToStart: {
      needsConfirmation: isMemoryOnlyStorage(
        session.persistentByDefault,
        boot.browserStorageState,
      ),
      onExit: actions.exitToStart,
    },
    siteHref: siteHrefFor(session.persistentByDefault, locale),
    arrivalNotice: entryNotice,
    photo: orUndefined(session.photo),
    preview: orUndefined(session.preview),
    exportServices: orUndefined(session.exportServices),
    finish: actions.finish,
    storage: storageControlsFor(
      boot.browserStorageState,
      session.browserStorage,
    ),
  };
}

function PwaUpdateNoticeGate(
  {
    available,
    dismissed,
    controller,
    sessionController,
    exportServices,
    busy,
    onDismiss,
  }: PwaUpdateNoticeGateProps,
) {
  if (!isPwaUpdateNoticeVisible(available, dismissed, controller)) return null;
  return (
    <PwaUpdateNotice
      controller={controller}
      sessionController={sessionController}
      exportServices={exportServices}
      busy={busy}
      onDismiss={onDismiss}
    />
  );
}

function SaveFailedNotice({ failed, text }: SaveFailedNoticeProps) {
  if (!failed) return null;
  return <FieldError>{text}</FieldError>;
}

function BootErrorRoute(
  { startPort, message, onRetry }: BootErrorRouteProps,
) {
  return (
    <ScreenShell>
      <BootErrorScreen
        message={orElse(message, "")}
        onRetry={withValue(startPort, onRetry)}
      />
    </ScreenShell>
  );
}

function DoneRoute(
  { pendingImportDialog, ...props }: DoneRouteProps,
) {
  return (
    <>
      <ScreenShell>
        <DoneScreen {...props} />
      </ScreenShell>
      {pendingImportDialog}
    </>
  );
}

function ShutdownRoute(props: ShutdownRouteProps) {
  return (
    <ScreenShell>
      <ShutdownScreen {...props} />
    </ScreenShell>
  );
}

function StartRoute(
  {
    start,
    conflict,
    onTakeOver,
    onBrowseOnly,
    pendingImportDialog,
  }: StartRouteProps,
) {
  if (conflict) {
    return (
      <ScreenShell>
        <TabConflictScreen
          onTakeOver={onTakeOver}
          onBrowseOnly={onBrowseOnly}
        />
      </ScreenShell>
    );
  }
  return (
    <>
      <ScreenShell>
        <StartScreen {...start} />
      </ScreenShell>
      {pendingImportDialog}
    </>
  );
}

function WizardRoute(
  {
    wizard,
    pwaUpdate,
    saveFailed,
    tabStatus,
    concept,
    onExitAfterTakeover,
  }: WizardRouteProps,
) {
  const strings = useStrings();
  const exportServices = wizard.exportServices;
  return (
    <>
      <PwaUpdateNoticeGate
        available={pwaUpdate.available}
        dismissed={pwaUpdate.dismissed}
        controller={pwaUpdate.controller}
        sessionController={wizard.controller}
        exportServices={exportServices}
        busy={pwaUpdate.busy}
        onDismiss={pwaUpdate.dismiss}
      />
      <SaveFailedNotice
        failed={saveFailed}
        text={strings.wizard.saveFailedNotice}
      />
      <TabTakenOverNotice
        status={tabStatus}
        concept={concept}
        exportServices={exportServices}
        onExit={onExitAfterTakeover}
      />
      <div
        class="app-host"
        inert={isReadOnlyBrowserTabStatus(tabStatus)}
      >
        <Wizard {...wizard} />
      </div>
    </>
  );
}

export function WizardAppRouter(props: WizardAppRouterProps) {
  const {
    session,
    boot,
    shutdown,
    pwaUpdate,
    tabOwnership,
    pdfImport,
    actions,
    saveFailed,
  } = props;
  const pendingImportDialog = (
    <PendingImportDialog
      pendingImport={pdfImport.pendingImport}
      error={pdfImport.pendingImportError}
      busy={pdfImport.pendingImportBusy}
      onContinue={pdfImport.continuePendingImport}
      onCancel={pdfImport.cancelPendingImport}
    />
  );

  if (boot.screen === SCREEN.loading) {
    return (
      <ScreenShell>
        <BootLoading />
      </ScreenShell>
    );
  }
  if (boot.screen === SCREEN.bootError) {
    return (
      <BootErrorRoute
        startPort={session.startPort}
        message={boot.bootError}
        onRetry={boot.boot}
      />
    );
  }
  if (boot.screen === SCREEN.done) {
    return (
      <DoneRoute
        onNew={actions.startFresh}
        onOpenPdf={pdfImport.openPdf}
        pendingImportDialog={pendingImportDialog}
      />
    );
  }
  if (boot.screen === SCREEN.shutdown) {
    return (
      <ShutdownRoute
        hasAnswers={conceptHasAnswers(session.controller)}
        error={shutdown.error}
        onClose={shutdown.closeWith}
        onBack={shutdown.backFromShutdown}
      />
    );
  }
  if (boot.screen === SCREEN.start) {
    return (
      <StartRoute
        start={startScreenPropsFor(props)}
        conflict={isConflictBrowserTabStatus(tabOwnership.state?.status)}
        onTakeOver={tabOwnership.takeOver}
        onBrowseOnly={tabOwnership.browseOnly}
        pendingImportDialog={pendingImportDialog}
      />
    );
  }
  return (
    <WizardRoute
      wizard={wizardPropsFor(props)}
      pwaUpdate={pwaUpdate}
      saveFailed={saveFailed}
      tabStatus={tabOwnership.state?.status}
      concept={session.controller.snapshot().concept}
      onExitAfterTakeover={actions.exitAfterTakeover}
    />
  );
}
