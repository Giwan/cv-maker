import { h } from "preact";
import { assert, assertEquals } from "./assert.ts";
import { BROWSER_TAB_STATUS } from "../src/constants/browser-tabs.ts";
import { STORAGE_MODE } from "../src/constants/browser-storage.ts";
import { BRITISH_ENGLISH_LOCALE } from "../src/constants/locale.ts";
import { SCREEN } from "../src/constants/screens.ts";
import { errorText } from "../src/locales.ts";
import { UI_EN_GB } from "../src/locales/ui-en-GB.ts";
import { useWizardBoot } from "../src/ui-preact/use-wizard-boot.ts";
import type { BrowserStorageState } from "../src/types/browser-storage.ts";
import type { WizardScreen } from "../src/types/ui/screens.ts";
import type { WizardBoot } from "../src/types/ui/wizard-boot.ts";
import type { AppSession } from "../src/types/ui/wizard.ts";
import {
  createPreactDocument,
  flushEffects,
  renderInto,
} from "./preact-harness.ts";
import {
  browserStorageStateFixture,
  conceptFixture,
  controllerFixture,
  sessionFixture,
  startPortFixture,
  storageFixture,
  tabCoordinatorFixture,
} from "./session-fixtures.ts";

function BootHarness(props: {
  session: AppSession;
  box: { boot?: WizardBoot };
}) {
  const boot = useWizardBoot({ session: props.session });
  props.box.boot = boot;
  return h("p", { class: "boot-screen" }, boot.screen);
}

async function renderBoot(session: AppSession) {
  const doc = createPreactDocument();
  const box: { boot?: WizardBoot } = {};
  renderInto(
    doc,
    h(BootHarness, { session, box }),
    BRITISH_ENGLISH_LOCALE,
  );
  await flushEffects();
  const current = (): WizardBoot => {
    if (!box.boot) throw new Error("boot ontbreekt in de testfixture");
    return box.boot;
  };
  return { doc, current };
}

Deno.test("useWizardBoot: starts a new concept without a start port", async () => {
  const calls: string[] = [];
  const { current } = await renderBoot(
    sessionFixture({
      controller: controllerFixture(calls),
      persistentByDefault: true,
    }),
  );

  assertEquals(current().screen, SCREEN.wizard);
  assertEquals(calls, ["startNewConcept"]);
});

Deno.test("useWizardBoot: reports missing tab support as a boot error", async () => {
  const { current } = await renderBoot(
    sessionFixture({ persistentByDefault: false }),
  );

  assertEquals(current().screen, SCREEN.bootError);
  assertEquals(
    current().bootError,
    errorText(new Error(UI_EN_GB.tabs.unsupported), UI_EN_GB),
  );
});

Deno.test("useWizardBoot: reports an unsupported tab status as a boot error", async () => {
  const calls: string[] = [];
  const coordinator = tabCoordinatorFixture(calls);
  coordinator.detectConflict = () => {
    calls.push("detectConflict");
    return Promise.resolve(BROWSER_TAB_STATUS.unsupported);
  };
  const { current } = await renderBoot(
    sessionFixture({
      tabCoordinator: coordinator,
      persistentByDefault: false,
    }),
  );

  assertEquals(current().screen, SCREEN.bootError);
  assertEquals(calls, ["detectConflict"]);
});

Deno.test("useWizardBoot: opens the browser start screen with storage", async () => {
  const calls: string[] = [];
  const { current } = await renderBoot(
    sessionFixture({
      tabCoordinator: tabCoordinatorFixture(calls),
      browserStorage: storageFixture(calls),
      persistentByDefault: false,
    }),
  );

  assertEquals(current().screen, SCREEN.start);
  assertEquals(calls, ["detectConflict", "refreshDrafts"]);
  assert(
    current().browserStorageState !== null,
    "the storage state must be applied",
  );
});

Deno.test("useWizardBoot: loads a stored concept from the start port", async () => {
  const calls: string[] = [];
  const concept = conceptFixture();
  const { current } = await renderBoot(
    sessionFixture({
      startPort: startPortFixture(calls, concept),
      persistentByDefault: true,
    }),
  );

  assertEquals(current().screen, SCREEN.start);
  assertEquals(current().storedConcept, concept);
  assertEquals(calls, ["loadConcept"]);
});

Deno.test("useWizardBoot: clears a missing stored concept", async () => {
  const calls: string[] = [];
  const { current } = await renderBoot(
    sessionFixture({
      startPort: startPortFixture(calls, null),
      persistentByDefault: true,
    }),
  );

  assertEquals(current().screen, SCREEN.start);
  assertEquals(current().storedConcept, null);
  assertEquals(calls, ["loadConcept", "clearConcept"]);
});

Deno.test("useWizardBoot: clears a stored concept without answers", async () => {
  const calls: string[] = [];
  const { current } = await renderBoot(
    sessionFixture({
      startPort: startPortFixture(calls, conceptFixture({})),
      persistentByDefault: true,
    }),
  );

  assertEquals(current().screen, SCREEN.start);
  assertEquals(current().storedConcept, null);
  assertEquals(calls, ["loadConcept", "clearConcept"]);
});

Deno.test("useWizardBoot: ignores a failing clear of a missing concept", async () => {
  const calls: string[] = [];
  const startPort = startPortFixture(calls, null);
  startPort.clearConcept = () => {
    calls.push("clearConcept");
    return Promise.reject(new Error("gone"));
  };
  const { current } = await renderBoot(
    sessionFixture({ startPort, persistentByDefault: true }),
  );

  assertEquals(current().screen, SCREEN.start);
  assertEquals(current().bootError, null);
  assertEquals(calls, ["loadConcept", "clearConcept"]);
});

Deno.test("useWizardBoot: shows unsupported tabs and boot errors on demand", async () => {
  const { current } = await renderBoot(
    sessionFixture({ persistentByDefault: true }),
  );

  current().showUnsupportedTabs();
  await flushEffects();
  assertEquals(current().screen, SCREEN.bootError);
  assertEquals(current().bootError, UI_EN_GB.tabs.unsupported);

  const cause = new Error("boom");
  current().showBootError(cause);
  await flushEffects();
  assertEquals(current().bootError, errorText(cause, UI_EN_GB));
});

Deno.test("useWizardBoot: follows storage updates and unsubscribes", async () => {
  const calls: string[] = [];
  const storage = storageFixture(calls);
  const subscription: {
    listener?: (state: BrowserStorageState) => void;
    unsubscribed: boolean;
  } = { unsubscribed: false };
  storage.subscribe = (listener) => {
    subscription.listener = listener;
    return () => {
      subscription.unsubscribed = true;
    };
  };
  const { doc, current } = await renderBoot(
    sessionFixture({
      tabCoordinator: tabCoordinatorFixture(calls),
      browserStorage: storage,
      persistentByDefault: false,
    }),
  );

  const next = browserStorageStateFixture({
    storageMode: STORAGE_MODE.remembered,
  });
  if (!subscription.listener) {
    throw new Error("storage listener ontbreekt in de testfixture");
  }
  subscription.listener(next);
  await flushEffects();
  assertEquals(current().browserStorageState, next);

  renderInto(doc, h("div", {}, "other"), BRITISH_ENGLISH_LOCALE);
  await flushEffects();
  assertEquals(
    subscription.unsubscribed,
    true,
    "unmount must unsubscribe from storage",
  );
});

Deno.test("useWizardBoot: boot retries after a failure", async () => {
  const calls: string[] = [];
  const startPort = startPortFixture(calls, conceptFixture());
  const { current } = await renderBoot(
    sessionFixture({
      startPort,
      persistentByDefault: true,
    }),
  );
  assertEquals(current().screen, SCREEN.start);

  current().showBootError(new Error("boom"));
  await flushEffects();
  assertEquals(current().screen, SCREEN.bootError);

  await current().boot(startPort);
  await flushEffects();
  assertEquals(current().screen, SCREEN.start);
  assertEquals(current().bootError, null);
});

Deno.test("useWizardBoot: setScreen moves between screens", async () => {
  const { current } = await renderBoot(
    sessionFixture({ persistentByDefault: true }),
  );
  const screens: WizardScreen[] = [SCREEN.start, SCREEN.done];
  for (const screen of screens) {
    current().setScreen(screen);
    await flushEffects();
    assertEquals(current().screen, screen);
  }
});
