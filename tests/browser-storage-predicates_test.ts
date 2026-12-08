import { assertEquals } from "./assert.ts";
import {
  isRememberedStorageMode,
  persistenceFailureMessage,
} from "../src/application/browser-storage-predicates.ts";
import {
  PERSISTENCE_KIND,
  STORAGE_MODE,
} from "../src/constants/browser-storage.ts";

Deno.test("browser storage predicates: remembered mode is classified explicitly", () => {
  assertEquals(isRememberedStorageMode(STORAGE_MODE.remembered), true);
  assertEquals(isRememberedStorageMode(STORAGE_MODE.temporary), false);
  assertEquals(isRememberedStorageMode(null), false);
  assertEquals(isRememberedStorageMode(undefined), false);
});

Deno.test("browser storage predicates: failed persistence exposes only its message", () => {
  assertEquals(
    persistenceFailureMessage({
      kind: PERSISTENCE_KIND.saveFailed,
      message: "opslaan mislukt",
      retriable: true,
    }),
    "opslaan mislukt",
  );
  assertEquals(
    persistenceFailureMessage({
      kind: PERSISTENCE_KIND.clearFailed,
      message: "verwijderen mislukt",
    }),
    "verwijderen mislukt",
  );
  assertEquals(
    persistenceFailureMessage({ kind: PERSISTENCE_KIND.idle }),
    null,
  );
  assertEquals(
    persistenceFailureMessage({
      kind: PERSISTENCE_KIND.saving,
      startedAt: "2026-01-01T00:00:00.000Z",
    }),
    null,
  );
});
