import { useEffect, useState } from "preact/hooks";
import { SCREEN } from "../constants/screens.ts";
import type { WizardAppProps } from "../types/ui/wizard.ts";
import { useUiLocale } from "./locale-context.ts";
import { useBrowserTabOwnership } from "./use-browser-tab-ownership.ts";
import { usePdfImport } from "./use-pdf-import.ts";
import { usePwaUpdate } from "./use-pwa-update.ts";
import { useSessionLifecycle } from "./use-session-lifecycle.ts";
import { useShutdown } from "./use-shutdown.ts";
import { useWizardActions } from "./use-wizard-actions.ts";
import { useWizardBoot } from "./use-wizard-boot.ts";
import { WizardAppRouter } from "./wizard-app-router.tsx";

export function WizardApp({ createSession }: WizardAppProps) {
  const { locale } = useUiLocale();
  const [saveFailed, setSaveFailed] = useState(false);
  const [entryNotice, setEntryNotice] = useState<string | null>(null);
  const [session] = useState(() => createSession(locale, setSaveFailed));
  const pwaUpdate = usePwaUpdate({
    saveNow: session.saveCoordinator?.saveNow,
    settleStorage: session.browserStorage?.settle,
  });
  const boot = useWizardBoot({ session });
  const shutdown = useShutdown({ session, setScreen: boot.setScreen });
  useSessionLifecycle({
    session,
    isPwaReloading: pwaUpdate.isReloading,
  });

  useEffect(() => {
    session.controller.setLocale(locale);
  }, [locale, session]);

  const tabOwnership = useBrowserTabOwnership({
    persistentByDefault: session.persistentByDefault,
    tabCoordinator: session.tabCoordinator,
    onUnsupported: boot.showUnsupportedTabs,
  });
  const claimActivation = tabOwnership.claimActivation;

  function openWizard(): void {
    boot.setScreen(SCREEN.wizard);
  }

  const pdfImport = usePdfImport({
    controller: session.controller,
    photoPort: session.photo?.port ?? null,
    browserStorage: session.browserStorage,
    saveNow: session.saveCoordinator?.saveNow,
    claimActivation,
    onOpened: setEntryNotice,
    openWizard,
  });
  const actions = useWizardActions({
    session,
    boot,
    claimActivation,
    setEntryNotice,
  });

  return (
    <WizardAppRouter
      session={session}
      locale={locale}
      boot={boot}
      shutdown={shutdown}
      pwaUpdate={pwaUpdate}
      tabOwnership={tabOwnership}
      pdfImport={pdfImport}
      actions={actions}
      saveFailed={saveFailed}
      entryNotice={entryNotice}
    />
  );
}
