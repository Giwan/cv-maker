import { assert, assertEquals } from "./assert.ts";
import { fixtureConcept, TINY_PNG } from "./char-pdf-fixtures.ts";
import { BROWSER_STORAGE_SCHEMA_VERSION } from "../src/constants/browser-storage.ts";
import { MIME_PNG } from "../src/constants/media.ts";
import { createMemoryDraftStore } from "../src/runtime/browser/memory-draft-store.ts";
import type { StoredDraft, StoredPhoto } from "../src/types/browser-storage.ts";
import { APP_VERSION } from "../src/version.ts";

function storedDraft(
  draftId: string,
  updatedAt = "2026-01-01T10:30:00.000Z",
): StoredDraft {
  const concept = fixtureConcept();
  concept.meta.updatedAt = updatedAt;
  return {
    draftId,
    storageSchemaVersion: BROWSER_STORAGE_SCHEMA_VERSION,
    concept,
    photoRef: { draftId },
    consentedAt: "2026-01-01T10:00:00.000Z",
    appVersion: APP_VERSION,
    writerSessionId: "test-session",
    writerRevision: 3,
  };
}

function storedPhoto(draftId: string): StoredPhoto {
  return {
    draftId,
    bytes: new Uint8Array(TINY_PNG),
    mimeType: MIME_PNG,
  };
}

Deno.test("memory draft store: summaries contain metadata without answers", async () => {
  const store = createMemoryDraftStore();
  const draft = storedDraft("draft-one");

  await store.saveDraft(draft, storedPhoto(draft.draftId));
  const summaries = await store.listDrafts();

  assertEquals(summaries.length, 1);
  assertEquals(summaries[0], {
    draftId: "draft-one",
    questionSetId: "fixture-set",
    questionSetVersion: 7,
    createdAt: "2026-01-01T10:00:00.000Z",
    updatedAt: "2026-01-01T10:30:00.000Z",
    hasPhoto: true,
    answerCount: Object.keys(draft.concept.answers).length,
    storageSchemaVersion: BROWSER_STORAGE_SCHEMA_VERSION,
  });
  assertEquals(JSON.stringify(summaries).includes("Ada Example"), false);
  assertEquals(
    JSON.stringify(summaries).includes("ada@example.invalid"),
    false,
  );
});

Deno.test("memory draft store: load returns draft and photo copies rather than mutable references", async () => {
  const store = createMemoryDraftStore();
  const draft = storedDraft("draft-one");
  const photo = storedPhoto(draft.draftId);

  await store.saveDraft(draft, photo);
  draft.concept.answers["basics.name"] = "Changed";
  photo.bytes[0] = 0;

  const loaded = await store.loadDraft("draft-one");
  if (!loaded) throw new Error("opgeslagen concept ontbreekt");
  assertEquals(loaded.draft.concept.answers["basics.name"], "Ada Example");
  assertEquals(loaded.photo?.bytes[0], TINY_PNG[0]);

  loaded.draft.concept.answers["basics.name"] = "Changed again";
  if (loaded.photo) loaded.photo.bytes[0] = 0;
  const reread = await store.loadDraft("draft-one");
  assertEquals(reread?.draft.concept.answers["basics.name"], "Ada Example");
  assertEquals(reread?.photo?.bytes[0], TINY_PNG[0]);
});

Deno.test("memory draft store: saving without a photo removes the previous photo record", async () => {
  const store = createMemoryDraftStore();
  const draft = storedDraft("draft-one");

  await store.saveDraft(draft, storedPhoto(draft.draftId));
  await store.saveDraft({ ...draft, photoRef: null }, null);
  const loaded = await store.loadDraft("draft-one");

  assertEquals(loaded?.draft.photoRef, null);
  assertEquals(loaded?.photo, null);
});

Deno.test("memory draft store: clear removes draft and photo while other drafts remain", async () => {
  const store = createMemoryDraftStore();
  const first = storedDraft("draft-one", "2026-01-01T10:30:00.000Z");
  const second = storedDraft("draft-two", "2026-01-02T10:30:00.000Z");

  await store.saveDraft(first, storedPhoto(first.draftId));
  await store.saveDraft(second, storedPhoto(second.draftId));
  await store.clearDraft(first.draftId);

  assertEquals(await store.loadDraft(first.draftId), null);
  const remaining = await store.loadDraft(second.draftId);
  assert(remaining !== null);
  assertEquals((await store.listDrafts()).map((draft) => draft.draftId), [
    second.draftId,
  ]);
});

Deno.test("memory draft store: summaries sort with the newest update first", async () => {
  const store = createMemoryDraftStore();
  const older = storedDraft("draft-older", "2026-01-01T10:30:00.000Z");
  const newer = storedDraft("draft-newer", "2026-01-02T10:30:00.000Z");

  await store.saveDraft(older, null);
  await store.saveDraft(newer, null);

  assertEquals((await store.listDrafts()).map((draft) => draft.draftId), [
    "draft-newer",
    "draft-older",
  ]);
});
