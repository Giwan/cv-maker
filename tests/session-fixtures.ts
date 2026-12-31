import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import { SCREEN } from "../src/constants/screens.ts";
import { BROWSER_TAB_STATUS } from "../src/constants/browser-tabs.ts";
import {
  PERSISTENCE_KIND,
  STORAGE_INTENT,
  STORAGE_MODE,
} from "../src/constants/browser-storage.ts";
import type {
  SaveCoordinator,
  SessionController,
  SessionSnapshot,
} from "../src/types/application.ts";
import type {
  BrowserStorageCoordinator,
  BrowserStorageState,
  StorageMode,
} from "../src/types/browser-storage.ts";
import type { BrowserTabCoordinator } from "../src/types/browser-tabs.ts";
import type { ConceptFile } from "../src/types/session.ts";
import type { WizardScreen } from "../src/types/ui/screens.ts";
import type { StartPort } from "../src/types/ui/start.ts";
import type { ShutdownPort } from "../src/types/ui/shutdown.ts";
import type {
  WizardBoot,
  WizardScreenSetter,
} from "../src/types/ui/wizard-boot.ts";
import type { AppSession } from "../src/types/ui/wizard.ts";

export function conceptFixture(
  answers: Record<string, unknown> = { "basics.name": "Giwan" },
): ConceptFile {
  const now = "2026-02-03T04:05:06.000Z";
  return {
    schemaVersion: SCHEMA_VERSION,
    questions: { id: "test", version: 1 },
    answers,
    ui: { lastStepId: "afronden" },
    meta: { createdAt: now, updatedAt: now, appVersion: "test" },
  };
}

export function controllerFixture(
  calls: string[],
  concept: ConceptFile | null = null,
): SessionController {
  return {
    snapshot: () => ({ concept }) as SessionSnapshot,
    startNewConcept: () => {
      calls.push("startNewConcept");
    },
    adoptConcept: (adopted: ConceptFile) => {
      calls.push(`adopt:${adopted.questions.id}`);
    },
    clearConcept: () => {
      calls.push("clearConcept");
    },
  } as SessionController;
}

export function browserStorageStateFixture(overrides: {
  storageMode?: StorageMode;
} = {}): BrowserStorageState {
  return {
    storageIntent: STORAGE_INTENT.temporary,
    storageMode: overrides.storageMode ?? STORAGE_MODE.temporary,
    persistence: { kind: PERSISTENCE_KIND.idle },
    activeDraftId: null,
    storedDrafts: [],
  };
}

export function storageFixture(
  calls: string[],
  resumeResult: ConceptFile | null = null,
): BrowserStorageCoordinator {
  return {
    snapshot: () => browserStorageStateFixture(),
    subscribe: () => () => {},
    refreshDrafts: () => {
      calls.push("refreshDrafts");
      return Promise.resolve();
    },
    prepareNewDraft: () => {
      calls.push("prepareNewDraft");
      return Promise.resolve();
    },
    resumeStoredDraft: (draftId: string) => {
      calls.push(`resume:${draftId}`);
      return Promise.resolve(resumeResult);
    },
    discardStoredDraft: (draftId: string) => {
      calls.push(`discard:${draftId}`);
      return Promise.resolve();
    },
    clearActiveStoredDraft: () => {
      calls.push("clearActiveStoredDraft");
      return Promise.resolve();
    },
  } as unknown as BrowserStorageCoordinator;
}

export function tabCoordinatorFixture(
  calls: string[],
): BrowserTabCoordinator {
  return {
    detectConflict: () => {
      calls.push("detectConflict");
      return Promise.resolve(BROWSER_TAB_STATUS.idle);
    },
    releaseActive: () => {
      calls.push("releaseActive");
      return Promise.resolve();
    },
  } as unknown as BrowserTabCoordinator;
}

export function saveCoordinatorFixture(calls: string[]): SaveCoordinator {
  return {
    saveNow: () => {
      calls.push("saveNow");
      return Promise.resolve();
    },
    cancelPending: () => {
      calls.push("cancelPending");
    },
    dispose: () => {},
  };
}

export function startPortFixture(
  calls: string[],
  concept: ConceptFile | null = null,
): StartPort {
  return {
    loadConcept: () => {
      calls.push("loadConcept");
      return Promise.resolve(concept);
    },
    clearConcept: () => {
      calls.push("clearConcept");
      return Promise.resolve();
    },
  };
}

export function sessionFixture(overrides: {
  controller?: SessionController;
  saveCoordinator?: SaveCoordinator | null;
  browserStorage?: BrowserStorageCoordinator | null;
  tabCoordinator?: BrowserTabCoordinator | null;
  startPort?: StartPort | null;
  shutdownPort?: ShutdownPort | null;
  persistentByDefault?: boolean;
} = {}): AppSession {
  return {
    controller: overrides.controller ?? ({} as SessionController),
    saveCoordinator: overrides.saveCoordinator ?? null,
    persistentByDefault: overrides.persistentByDefault ?? false,
    browserStorage: overrides.browserStorage ?? null,
    tabCoordinator: overrides.tabCoordinator ?? null,
    startPort: overrides.startPort ?? null,
    shutdownPort: overrides.shutdownPort ?? null,
    photo: null,
    preview: null,
    exportServices: null,
  };
}

export function screenSetter(initial: WizardScreen) {
  let current = initial;
  const setScreen: WizardScreenSetter = (update) => {
    current = typeof update === "function" ? update(current) : update;
  };
  return { setScreen, current: () => current };
}

export function bootFixture(overrides: {
  storedConcept?: ConceptFile | null;
  browserStorageState?: BrowserStorageState | null;
  calls?: string[];
} = {}): WizardBoot {
  const calls = overrides.calls ?? [];
  let screen: WizardScreen = SCREEN.start;
  let storedConcept = overrides.storedConcept ?? null;
  return {
    screen,
    bootError: null,
    storedConcept,
    storedDrafts: [],
    browserStorageState: overrides.browserStorageState ?? null,
    setScreen: (update) => {
      screen = typeof update === "function" ? update(screen) : update;
      calls.push(`setScreen:${screen}`);
    },
    setStoredConcept: (update) => {
      storedConcept = typeof update === "function"
        ? update(storedConcept)
        : update;
      calls.push(
        `setStoredConcept:${storedConcept === null ? "null" : "concept"}`,
      );
    },
    showUnsupportedTabs: () => {
      calls.push("showUnsupportedTabs");
    },
    showBootError: (cause: unknown) => {
      calls.push(
        `showBootError:${cause instanceof Error ? cause.message : "unknown"}`,
      );
    },
    boot: () => Promise.resolve(),
  };
}
