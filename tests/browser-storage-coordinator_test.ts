import { assert, assertEquals } from "./assert.ts";
import {
  errorMessage,
  FIXTURE_PHOTO_FILE,
  fixtureConcept,
  fixtureConceptWithoutPhoto,
  fixtureQuestions,
  TINY_PNG,
} from "./char-pdf-fixtures.ts";
import { createSaveCoordinator } from "../src/application/save-coordinator.ts";
import { createSessionController } from "../src/application/session-controller.ts";
import {
  PERSISTENCE_KIND,
  STORAGE_INTENT,
  STORAGE_MODE,
} from "../src/constants/browser-storage.ts";
import { UI_ERROR } from "../src/constants/errors.ts";
import { MIME_PNG } from "../src/constants/media.ts";
import { QID } from "../src/constants/qids.ts";
import { photoFileName } from "../src/media.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { createBrowserStorageCoordinator } from "../src/runtime/browser/browser-storage-coordinator.ts";
import { createMemoryDraftStore } from "../src/runtime/browser/memory-draft-store.ts";
import { createMemoryPhotoPort } from "../src/runtime/browser/memory-photo-port.ts";
import { assert as assertPresent } from "../src/guards.ts";
import type { SessionController } from "../src/types/application.ts";
import type { BrowserDraftStore } from "../src/types/browser-storage.ts";
import type { Clock } from "../src/types/clock.ts";
import type { ConceptFile } from "../src/types/session.ts";
import { APP_VERSION } from "../src/version.ts";

const FIXED_MOMENT = new Date("2026-02-03T04:05:06.000Z");

const fixedClock: Clock = {
  now: () => new Date(FIXED_MOMENT.getTime()),
};

function harness(
  store: BrowserDraftStore = createMemoryDraftStore(),
  concept: ConceptFile | null = fixtureConcept(),
) {
  const controller = createSessionController({
    questions: fixtureQuestions(),
    appVersion: APP_VERSION,
    initialConcept: concept,
    clock: fixedClock,
  });
  const photoPort = createMemoryPhotoPort(fixedClock);
  const ids = ["draft-one", "draft-two"];
  const coordinator = createBrowserStorageCoordinator({
    controller,
    store,
    photoPort,
    appVersion: APP_VERSION,
    clock: fixedClock,
    createDraftId: () => ids.shift() ?? "draft-extra",
  });
  return { controller, store, photoPort, coordinator };
}

function currentConcept(controller: SessionController): ConceptFile {
  const concept = controller.snapshot().concept;
  assertPresent(concept, "Expected a concept");
  return concept;
}

function seedPhoto(
  photoPort: ReturnType<typeof createMemoryPhotoPort>,
): void {
  photoPort.seed(FIXTURE_PHOTO_FILE, { bytes: TINY_PNG, mime: MIME_PNG });
}

Deno.test("browser storage coordinator: a temporary draft writes nothing", async () => {
  const { controller, coordinator, store } = harness();

  await coordinator.save(currentConcept(controller));

  assertEquals(await store.listDrafts(), []);
  assertEquals(coordinator.snapshot().storageIntent, STORAGE_INTENT.temporary);
  assertEquals(coordinator.snapshot().storageMode, STORAGE_MODE.temporary);
  assertEquals(coordinator.snapshot().persistence.kind, PERSISTENCE_KIND.idle);
});

Deno.test("browser storage coordinator: choosing remembered writes draft and photo before establishing the state", async () => {
  const { coordinator, store, photoPort } = harness();
  seedPhoto(photoPort);

  const chosen = await coordinator.chooseRemembered();

  assertEquals(chosen, true);
  assertEquals(coordinator.snapshot().storageIntent, STORAGE_INTENT.remembered);
  assertEquals(coordinator.snapshot().storageMode, STORAGE_MODE.remembered);
  assertEquals(coordinator.snapshot().persistence.kind, PERSISTENCE_KIND.saved);
  assertEquals(coordinator.snapshot().activeDraftId, "draft-one");
  const loaded = await store.loadDraft("draft-one");
  if (!loaded?.photo) throw new Error("opgeslagen concept of foto ontbreekt");
  assertEquals(loaded.draft.consentedAt, FIXED_MOMENT.toISOString());
  assertEquals(loaded.draft.appVersion, APP_VERSION);
  assertEquals(loaded.photo.mimeType, MIME_PNG);
  assertEquals([...loaded.photo.bytes], [...TINY_PNG]);
  assertEquals((await store.listDrafts())[0].draftId, "draft-one");
});

Deno.test("browser storage coordinator: remembered writes carry writer identity and a monotonic revision", async () => {
  const base = harness();
  let writable = true;
  const coordinator = createBrowserStorageCoordinator({
    controller: base.controller,
    store: base.store,
    photoPort: base.photoPort,
    appVersion: APP_VERSION,
    clock: fixedClock,
    createDraftId: () => "draft-one",
    writerSessionId: () => "tab-session-one",
    canWrite: () => writable,
  });

  await coordinator.chooseRemembered();
  const first = await base.store.loadDraft("draft-one");
  assertEquals(first?.draft.writerSessionId, "tab-session-one");
  assertEquals(first?.draft.writerRevision, 1);

  base.controller.setAnswer(QID.name, "Aangepast");
  await coordinator.save(currentConcept(base.controller));
  const second = await base.store.loadDraft("draft-one");
  assertEquals(second?.draft.writerRevision, 2);
  assert(
    (second?.draft.writerRevision ?? 0) > (first?.draft.writerRevision ?? 0),
  );

  const revisionBeforeBlock = second?.draft.writerRevision;
  writable = false;
  base.controller.setAnswer(QID.name, "Te laat");
  const ownershipError = await errorMessage(() =>
    coordinator.save(currentConcept(base.controller))
  );
  assertEquals(
    ownershipError,
    UI_NL_NL.errors[UI_ERROR.writeOwnershipLost](),
  );
  assertEquals(
    coordinator.snapshot().persistence.kind,
    PERSISTENCE_KIND.saveFailed,
  );
  const blocked = await base.store.loadDraft("draft-one");
  assertEquals(blocked?.draft.writerRevision, revisionBeforeBlock);
  assertEquals(blocked?.draft.concept.answers[QID.name], "Aangepast");

  let clearRejected = false;
  try {
    await coordinator.clearActiveStoredDraft();
  } catch {
    clearRejected = true;
  }
  assertEquals(clearRejected, true);
  assertEquals((await base.store.listDrafts()).length, 1);
});

function failingWriteStore(store: BrowserDraftStore): BrowserDraftStore {
  return {
    ...store,
    saveDraft: () => Promise.reject(new Error("schijf vol")),
  };
}

Deno.test("browser storage coordinator: save writes the supplied concept snapshot", async () => {
  const { controller, coordinator, store } = harness();
  await coordinator.chooseRemembered();
  const supplied = currentConcept(controller);
  controller.setAnswer(QID.name, "Latere wijziging");

  await coordinator.save(supplied);

  const stored = await store.loadDraft("draft-one");
  assertEquals(stored?.draft.concept, supplied);
});

Deno.test("browser storage coordinator: a failed first write keeps intent visible without establishing remembered storage", async () => {
  const store = createMemoryDraftStore();
  const { coordinator } = harness(failingWriteStore(store));

  const chosen = await coordinator.chooseRemembered();

  assertEquals(chosen, false);
  assertEquals(coordinator.snapshot().storageIntent, STORAGE_INTENT.remembered);
  assertEquals(coordinator.snapshot().storageMode, STORAGE_MODE.temporary);
  assertEquals(
    coordinator.snapshot().persistence.kind,
    PERSISTENCE_KIND.saveFailed,
  );
  assertEquals(await store.listDrafts(), []);
});

Deno.test("browser storage coordinator: a failed first write leaves identity uncommitted for a clean retry", async () => {
  const backing = createMemoryDraftStore();
  const controlled = controlledStore(backing);
  const base = harness(controlled.store);
  let persistenceRequests = 0;
  const coordinator = createBrowserStorageCoordinator({
    controller: base.controller,
    store: controlled.store,
    photoPort: base.photoPort,
    persistencePort: {
      persist: () => {
        persistenceRequests += 1;
        return Promise.resolve(true);
      },
    },
    appVersion: APP_VERSION,
    clock: fixedClock,
    createDraftId: () => "draft-one",
  });
  controlled.failWrites();

  const failed = await coordinator.chooseRemembered();

  assertEquals(failed, false);
  assertEquals(coordinator.snapshot().activeDraftId, null);
  assertEquals(persistenceRequests, 0);
  controlled.recoverWrites();
  const retried = await coordinator.chooseRemembered();

  assertEquals(retried, true);
  assertEquals(coordinator.snapshot().activeDraftId, "draft-one");
  assertEquals(persistenceRequests, 1);
  assertEquals((await backing.listDrafts()).length, 1);
});

Deno.test("browser storage coordinator: browser persistence is requested once after the first successful remembered write", async () => {
  const base = harness();
  let requests = 0;
  const coordinator = createBrowserStorageCoordinator({
    controller: base.controller,
    store: base.store,
    photoPort: base.photoPort,
    persistencePort: {
      persist: () => {
        requests += 1;
        return Promise.resolve(true);
      },
    },
    appVersion: APP_VERSION,
    clock: fixedClock,
    createDraftId: () => "draft-one",
  });

  await coordinator.chooseRemembered();
  await coordinator.save(currentConcept(base.controller));

  assertEquals(requests, 1);
});

Deno.test("browser storage coordinator: withdrawal deletes storage first and keeps the in-memory draft", async () => {
  const { coordinator, store, controller } = harness();
  const conceptBefore = controller.snapshot().concept;

  await coordinator.chooseRemembered();
  const withdrawn = await coordinator.chooseTemporary();

  assertEquals(withdrawn, true);
  assertEquals(await store.listDrafts(), []);
  assertEquals(controller.snapshot().concept, conceptBefore);
  assertEquals(coordinator.snapshot().storageIntent, STORAGE_INTENT.temporary);
  assertEquals(coordinator.snapshot().storageMode, STORAGE_MODE.temporary);
  assertEquals(coordinator.snapshot().activeDraftId, null);
});

Deno.test("browser storage coordinator: resuming seeds the memory photo port and marks the draft remembered", async () => {
  const store = createMemoryDraftStore();
  const first = harness(store);
  seedPhoto(first.photoPort);
  await first.coordinator.chooseRemembered();
  const second = harness(store, null);

  const resumed = await second.coordinator.resumeStoredDraft("draft-one");

  if (!resumed) throw new Error("hervat concept ontbreekt");
  const file = photoFileName(resumed.answers[QID.photo]);
  assert(file !== null);
  assertEquals([...(await second.photoPort.read(file ?? "") ?? [])], [
    ...TINY_PNG,
  ]);
  assertEquals(
    second.coordinator.snapshot().storageMode,
    STORAGE_MODE.remembered,
  );
  assertEquals(second.coordinator.snapshot().activeDraftId, "draft-one");
  assertEquals(second.controller.snapshot().concept, resumed);

  second.controller.setAnswer(QID.name, "Na hervatten");
  await second.coordinator.save(currentConcept(second.controller));
  const rewritten = await store.loadDraft("draft-one");
  assertEquals(rewritten?.draft.writerRevision, 2);
});

function controlledStore(store: BrowserDraftStore) {
  let writesFail = false;
  let clearsFail = false;
  return {
    store: {
      ...store,
      saveDraft: (
        draft: Parameters<BrowserDraftStore["saveDraft"]>[0],
        photo: Parameters<BrowserDraftStore["saveDraft"]>[1],
      ) =>
        writesFail
          ? Promise.reject(new Error("schrijven mislukt"))
          : store.saveDraft(draft, photo),
      clearDraft: (draftId: string) =>
        clearsFail
          ? Promise.reject(new Error("wissen mislukt"))
          : store.clearDraft(draftId),
    } satisfies BrowserDraftStore,
    failWrites: () => {
      writesFail = true;
    },
    recoverWrites: () => {
      writesFail = false;
    },
    failClears: () => {
      clearsFail = true;
    },
  };
}

Deno.test("browser storage coordinator: a later write failure keeps established remembered mode honest", async () => {
  const backing = createMemoryDraftStore();
  const controlled = controlledStore(backing);
  const { controller, coordinator } = harness(controlled.store);
  await coordinator.chooseRemembered();
  controlled.failWrites();

  const message = await errorMessage(() =>
    coordinator.save(currentConcept(controller))
  );

  assertEquals(message, UI_NL_NL.errors[UI_ERROR.storageWriteFailed]());
  assertEquals(coordinator.snapshot().storageMode, STORAGE_MODE.remembered);
  assertEquals(
    coordinator.snapshot().persistence.kind,
    PERSISTENCE_KIND.saveFailed,
  );
  assertEquals((await backing.listDrafts()).length, 1);
});

Deno.test("browser storage coordinator: a failed write is retried when the same revision is flushed again", async () => {
  const backing = createMemoryDraftStore();
  const controlled = controlledStore(backing);
  const { controller, coordinator } = harness(controlled.store);
  const successes: boolean[] = [];
  const errors: unknown[] = [];
  const saveCoordinator = createSaveCoordinator({
    controller,
    savePort: coordinator,
    onSaved: () => successes.push(true),
    onError: (error) => errors.push(error),
  });
  await coordinator.chooseRemembered();
  controller.setAnswer(QID.name, "Opnieuw proberen");
  controlled.failWrites();

  await saveCoordinator.saveNow();

  assertEquals(errors.length, 1);
  assertEquals(successes.length, 0);
  controlled.recoverWrites();
  await saveCoordinator.saveNow();

  assertEquals(successes.length, 1);
  assertEquals(errors.length, 1);
  assertEquals(
    (await backing.loadDraft("draft-one"))?.draft.concept.answers[QID.name],
    "Opnieuw proberen",
  );
  saveCoordinator.dispose();
});

Deno.test("browser storage coordinator: clearing after a direct remembered opt-in persists empty answers", async () => {
  const store = createMemoryDraftStore();
  const base = harness(store, null);
  const saveCoordinator = createSaveCoordinator({
    controller: base.controller,
    savePort: base.coordinator,
    debounceMs: 100_000,
  });
  base.controller.startNewConcept();
  base.controller.setAnswer(QID.name, "Direct opt-in");
  saveCoordinator.cancelPending();
  assertEquals(await base.coordinator.chooseRemembered(), true);

  base.controller.removeAnswer(QID.name);
  await saveCoordinator.saveNow();

  assertEquals(
    (await store.loadDraft("draft-one"))?.draft.concept.answers,
    {},
  );
  saveCoordinator.dispose();
});

Deno.test("browser storage coordinator: a temporary no-op does not make a failed first remembered write persistent", async () => {
  const backing = createMemoryDraftStore();
  const controlled = controlledStore(backing);
  const base = harness(controlled.store, null);
  const saveCoordinator = createSaveCoordinator({
    controller: base.controller,
    savePort: base.coordinator,
    debounceMs: 100_000,
  });
  base.controller.startNewConcept();
  base.controller.setAnswer(QID.name, "Alleen tijdelijk");
  await saveCoordinator.saveNow();
  controlled.failWrites();
  assertEquals(await base.coordinator.chooseRemembered(), false);
  controlled.recoverWrites();

  base.controller.removeAnswer(QID.name);
  await saveCoordinator.saveNow();

  assertEquals(await backing.listDrafts(), []);
  saveCoordinator.dispose();
});

Deno.test("browser storage coordinator: initial temporary answers do not count as persistent history", async () => {
  const backing = createMemoryDraftStore();
  const controlled = controlledStore(backing);
  const initial = fixtureConceptWithoutPhoto();
  initial.answers = { [QID.name]: "Alleen geheugen" };
  const base = harness(controlled.store, initial);
  const saveCoordinator = createSaveCoordinator({
    controller: base.controller,
    savePort: base.coordinator,
    debounceMs: 100_000,
  });
  controlled.failWrites();
  assertEquals(await base.coordinator.chooseRemembered(), false);
  controlled.recoverWrites();

  base.controller.removeAnswer(QID.name);
  await saveCoordinator.saveNow();

  assertEquals(await backing.listDrafts(), []);
  saveCoordinator.dispose();
});

Deno.test("browser storage coordinator: a failed withdrawal never presents the draft as temporary", async () => {
  const backing = createMemoryDraftStore();
  const controlled = controlledStore(backing);
  const { coordinator } = harness(controlled.store);
  await coordinator.chooseRemembered();
  controlled.failClears();

  const withdrawn = await coordinator.chooseTemporary();

  assertEquals(withdrawn, false);
  assertEquals(coordinator.snapshot().storageIntent, STORAGE_INTENT.remembered);
  assertEquals(coordinator.snapshot().storageMode, STORAGE_MODE.remembered);
  assertEquals(
    coordinator.snapshot().persistence.kind,
    PERSISTENCE_KIND.clearFailed,
  );
  assertEquals((await backing.listDrafts()).length, 1);
});

Deno.test("browser storage coordinator: cancelling pending saves before a central clear prevents restoration", async () => {
  const store = createMemoryDraftStore();
  const base = harness(store);
  const saves: ConceptFile[] = [];
  const saveCoordinator = createSaveCoordinator({
    controller: base.controller,
    savePort: {
      save: (concept) => {
        saves.push(concept);
        return base.coordinator.save(concept);
      },
    },
    debounceMs: 20,
  });

  await base.coordinator.chooseRemembered();
  base.controller.setAnswer(QID.name, "Te laat voor wissen");
  saveCoordinator.cancelPending();
  await base.coordinator.clearActiveStoredDraft();
  await new Promise((resolve) => setTimeout(resolve, 30));

  assertEquals(await store.listDrafts(), []);
  assertEquals(saves.length, 0);
  saveCoordinator.dispose();
});

Deno.test("browser storage coordinator: write and clear operations are serialised", async () => {
  const backing = createMemoryDraftStore();
  const events: string[] = [];
  let releaseWrite: () => void = () => {};
  const writeGate = new Promise<void>((resolve) => {
    releaseWrite = resolve;
  });
  const store: BrowserDraftStore = {
    ...backing,
    saveDraft: async (draft, photo) => {
      events.push("save:start");
      await writeGate;
      await backing.saveDraft(draft, photo);
      events.push("save:end");
    },
    clearDraft: async (draftId) => {
      events.push("clear");
      await backing.clearDraft(draftId);
    },
  };
  const { coordinator } = harness(store);

  const remembering = coordinator.chooseRemembered();
  const withdrawal = coordinator.chooseTemporary();
  releaseWrite();
  await Promise.all([remembering, withdrawal]);

  assertEquals(events, ["save:start", "save:end", "clear"]);
  assertEquals(coordinator.snapshot().storageMode, STORAGE_MODE.temporary);
});

Deno.test("browser storage coordinator: an imported pdf stays temporary until the user chooses otherwise", async () => {
  const { controller, coordinator, store } = harness();

  await coordinator.prepareImportedDraft();
  await coordinator.save(currentConcept(controller));

  assertEquals(await store.listDrafts(), []);
  assertEquals(coordinator.snapshot().storageIntent, STORAGE_INTENT.temporary);
  assertEquals(coordinator.snapshot().storageMode, STORAGE_MODE.temporary);
});

Deno.test("browser storage coordinator: a failed import-photo preservation read aborts before reset", async () => {
  const store = createMemoryDraftStore();
  const base = harness(store);
  seedPhoto(base.photoPort);
  let failRead = false;
  let clears = 0;
  const photoPort = {
    ...base.photoPort,
    read: (file: string) => {
      if (failRead) return Promise.reject(new Error("lezen mislukt"));
      return base.photoPort.read(file);
    },
    clear: () => {
      clears += 1;
      base.photoPort.clear();
    },
  };
  const coordinator = createBrowserStorageCoordinator({
    controller: base.controller,
    store,
    photoPort,
    appVersion: APP_VERSION,
    clock: fixedClock,
    createDraftId: () => "draft-one",
  });
  await coordinator.chooseRemembered();
  const imported = await base.photoPort.save({
    bytes: TINY_PNG,
    mime: MIME_PNG,
  });
  failRead = true;

  const message = await errorMessage(() =>
    coordinator.prepareImportedDraft(imported)
  );

  failRead = false;
  assertEquals(message, UI_NL_NL.errors[UI_ERROR.storageReadFailed]());
  assertEquals(clears, 0);
  assertEquals(coordinator.snapshot().activeDraftId, "draft-one");
  assertEquals([...(await base.photoPort.read(FIXTURE_PHOTO_FILE) ?? [])], [
    ...TINY_PNG,
  ]);
});

Deno.test("browser storage coordinator: the active draft cannot be discarded through the start-list action", async () => {
  const { coordinator } = harness();
  await coordinator.chooseRemembered();

  const message = await errorMessage(() =>
    coordinator.discardStoredDraft("draft-one")
  );

  assertEquals(message, UI_NL_NL.errors[UI_ERROR.activeDraftDiscard]());
});

Deno.test("browser storage coordinator: discarding another stored draft leaves the active draft untouched", async () => {
  const store = createMemoryDraftStore();
  const { coordinator } = harness(store);
  await coordinator.chooseRemembered();
  const other = harness(store);
  await other.coordinator.chooseRemembered();

  await coordinator.discardStoredDraft("draft-two");

  assertEquals((await store.listDrafts()).map((draft) => draft.draftId), [
    "draft-one",
  ]);
  assertEquals(coordinator.snapshot().activeDraftId, "draft-one");
});
