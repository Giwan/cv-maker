import { assertEquals } from "./assert.ts";
import { useWizardActions } from "../src/ui-preact/use-wizard-actions.ts";
import {
  bootFixture,
  conceptFixture,
  controllerFixture,
  saveCoordinatorFixture,
  sessionFixture,
  startPortFixture,
  storageFixture,
  tabCoordinatorFixture,
} from "./session-fixtures.ts";

Deno.test("startFresh: prepares a fresh draft and opens the wizard", async () => {
  const calls: string[] = [];
  const notices: (string | null)[] = [];
  const actions = useWizardActions({
    session: sessionFixture({
      controller: controllerFixture(calls),
      browserStorage: storageFixture(calls),
    }),
    boot: bootFixture({ calls }),
    claimActivation: () => Promise.resolve(true),
    setEntryNotice: (update) => {
      notices.push(typeof update === "function" ? update(null) : update);
    },
  });

  await actions.startFresh();
  assertEquals(calls, [
    "prepareNewDraft",
    "setStoredConcept:null",
    "startNewConcept",
    "setScreen:wizard",
  ]);
  assertEquals(notices, [null]);
});

Deno.test("startFresh: does nothing when the activation claim is denied", async () => {
  const calls: string[] = [];
  const actions = useWizardActions({
    session: sessionFixture({
      controller: controllerFixture(calls),
      browserStorage: storageFixture(calls),
    }),
    boot: bootFixture({ calls }),
    claimActivation: () => Promise.resolve(false),
    setEntryNotice: () => {},
  });

  await actions.startFresh();
  assertEquals(calls, []);
});

Deno.test("startFresh: clears the start port without browser storage", async () => {
  const calls: string[] = [];
  const actions = useWizardActions({
    session: sessionFixture({
      controller: controllerFixture(calls),
      startPort: startPortFixture(calls),
    }),
    boot: bootFixture({ calls }),
    claimActivation: () => Promise.resolve(true),
    setEntryNotice: () => {},
  });

  await actions.startFresh();
  assertEquals(calls, [
    "clearConcept",
    "setStoredConcept:null",
    "startNewConcept",
    "setScreen:wizard",
  ]);
});

Deno.test("resumeStored: resumes a browser draft and opens the wizard", async () => {
  const calls: string[] = [];
  const actions = useWizardActions({
    session: sessionFixture({
      browserStorage: storageFixture(calls, conceptFixture()),
    }),
    boot: bootFixture({ calls }),
    claimActivation: () => Promise.resolve(true),
    setEntryNotice: () => {},
  });

  await actions.resumeStored("draft-1");
  assertEquals(calls, ["resume:draft-1", "setScreen:wizard"]);
});

Deno.test("resumeStored: stays put when the draft has no concept", async () => {
  const calls: string[] = [];
  const actions = useWizardActions({
    session: sessionFixture({ browserStorage: storageFixture(calls) }),
    boot: bootFixture({ calls }),
    claimActivation: () => Promise.resolve(true),
    setEntryNotice: () => {},
  });

  await actions.resumeStored("draft-1");
  assertEquals(calls, ["resume:draft-1"]);
});

Deno.test("resumeStored: reports a resume failure as a boot error", async () => {
  const calls: string[] = [];
  const storage = storageFixture(calls);
  storage.resumeStoredDraft = () => Promise.reject(new Error("gone"));
  const actions = useWizardActions({
    session: sessionFixture({ browserStorage: storage }),
    boot: bootFixture({ calls }),
    claimActivation: () => Promise.resolve(true),
    setEntryNotice: () => {},
  });

  await actions.resumeStored("draft-1");
  assertEquals(calls, ["showBootError:gone"]);
});

Deno.test("resumeStored: adopts the legacy concept without a draft id", async () => {
  const calls: string[] = [];
  const actions = useWizardActions({
    session: sessionFixture({ controller: controllerFixture(calls) }),
    boot: bootFixture({ calls, storedConcept: conceptFixture() }),
    claimActivation: () => Promise.resolve(true),
    setEntryNotice: () => {},
  });

  await actions.resumeStored();
  assertEquals(calls, ["adopt:test", "setScreen:wizard"]);
});

Deno.test("resumeStored: does nothing without a stored concept", async () => {
  const calls: string[] = [];
  const actions = useWizardActions({
    session: sessionFixture({ controller: controllerFixture(calls) }),
    boot: bootFixture({ calls }),
    claimActivation: () => Promise.resolve(true),
    setEntryNotice: () => {},
  });

  await actions.resumeStored();
  assertEquals(calls, []);
});

Deno.test("resumeStored: does nothing when the claim is denied", async () => {
  const calls: string[] = [];
  const actions = useWizardActions({
    session: sessionFixture({
      browserStorage: storageFixture(calls, conceptFixture()),
    }),
    boot: bootFixture({ calls }),
    claimActivation: () => Promise.resolve(false),
    setEntryNotice: () => {},
  });

  await actions.resumeStored("draft-1");
  assertEquals(calls, []);
});

Deno.test("discardStoredDraft: discards the draft and releases the tab", async () => {
  const calls: string[] = [];
  const actions = useWizardActions({
    session: sessionFixture({
      browserStorage: storageFixture(calls),
      tabCoordinator: tabCoordinatorFixture(calls),
    }),
    boot: bootFixture({ calls }),
    claimActivation: () => Promise.resolve(true),
    setEntryNotice: () => {},
  });

  await actions.discardStoredDraft("draft-1");
  assertEquals(calls, ["discard:draft-1", "releaseActive"]);
});

Deno.test("discardStoredDraft: does nothing when the claim is denied", async () => {
  const calls: string[] = [];
  const actions = useWizardActions({
    session: sessionFixture({
      browserStorage: storageFixture(calls),
      tabCoordinator: tabCoordinatorFixture(calls),
    }),
    boot: bootFixture({ calls }),
    claimActivation: () => Promise.resolve(false),
    setEntryNotice: () => {},
  });

  await actions.discardStoredDraft("draft-1");
  assertEquals(calls, []);
});

Deno.test("exitToStart: clears the memory draft without persistent storage", async () => {
  const calls: string[] = [];
  const actions = useWizardActions({
    session: sessionFixture({
      controller: controllerFixture(calls),
      browserStorage: storageFixture(calls),
      tabCoordinator: tabCoordinatorFixture(calls),
      persistentByDefault: false,
    }),
    boot: bootFixture({ calls, browserStorageState: null }),
    claimActivation: () => Promise.resolve(true),
    setEntryNotice: () => {},
  });

  await actions.exitToStart();
  assertEquals(calls, [
    "prepareNewDraft",
    "clearConcept",
    "releaseActive",
    "setScreen:start",
  ]);
});

Deno.test("exitToStart: persists the current draft with persistent storage", async () => {
  const calls: string[] = [];
  const actions = useWizardActions({
    session: sessionFixture({
      controller: controllerFixture(calls, conceptFixture()),
      saveCoordinator: saveCoordinatorFixture(calls),
      tabCoordinator: tabCoordinatorFixture(calls),
      persistentByDefault: true,
    }),
    boot: bootFixture({ calls }),
    claimActivation: () => Promise.resolve(true),
    setEntryNotice: () => {},
  });

  await actions.exitToStart();
  assertEquals(calls, [
    "saveNow",
    "setStoredConcept:concept",
    "releaseActive",
    "setScreen:start",
  ]);
});

Deno.test("exitAfterTakeover: clears the draft and returns to start", async () => {
  const calls: string[] = [];
  const actions = useWizardActions({
    session: sessionFixture({
      controller: controllerFixture(calls),
      browserStorage: storageFixture(calls),
    }),
    boot: bootFixture({ calls }),
    claimActivation: () => Promise.resolve(true),
    setEntryNotice: () => {},
  });

  await actions.exitAfterTakeover();
  assertEquals(calls, [
    "prepareNewDraft",
    "clearConcept",
    "setStoredConcept:null",
    "setScreen:start",
  ]);
});

Deno.test("finish: is undefined without a start port", () => {
  const actions = useWizardActions({
    session: sessionFixture({ startPort: null }),
    boot: bootFixture(),
    claimActivation: () => Promise.resolve(true),
    setEntryNotice: () => {},
  });

  assertEquals(actions.finish, undefined);
});

Deno.test("finish: clears the stored concept and completes", async () => {
  const calls: string[] = [];
  const actions = useWizardActions({
    session: sessionFixture({
      controller: controllerFixture(calls),
      browserStorage: storageFixture(calls),
      tabCoordinator: tabCoordinatorFixture(calls),
      startPort: startPortFixture(calls),
    }),
    boot: bootFixture({ calls }),
    claimActivation: () => Promise.resolve(true),
    setEntryNotice: () => {},
  });
  const finish = actions.finish;
  if (!finish) throw new Error("finish services ontbreken in de testfixture");

  await finish.clearStoredConcept();
  assertEquals(calls, ["clearActiveStoredDraft"]);

  finish.onFinished();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assertEquals(calls, [
    "clearActiveStoredDraft",
    "releaseActive",
    "setStoredConcept:null",
    "clearConcept",
    "setScreen:done",
  ]);
});

Deno.test("finish: completes without a tab coordinator", async () => {
  const calls: string[] = [];
  const actions = useWizardActions({
    session: sessionFixture({
      controller: controllerFixture(calls),
      startPort: startPortFixture(calls),
    }),
    boot: bootFixture({ calls }),
    claimActivation: () => Promise.resolve(true),
    setEntryNotice: () => {},
  });
  const finish = actions.finish;
  if (!finish) throw new Error("finish services ontbreken in de testfixture");

  finish.onFinished();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assertEquals(calls, [
    "setStoredConcept:null",
    "clearConcept",
    "setScreen:done",
  ]);
});
