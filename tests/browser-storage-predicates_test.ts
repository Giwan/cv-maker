import { assertEquals } from "./assert.ts";
import {
  isRememberedStorageMode,
  persistenceFailureCode,
} from "../src/application/browser-storage-predicates.ts";
import { UI_ERROR } from "../src/constants/errors.ts";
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

Deno.test("browser storage predicates: failed persistence exposes its error code", () => {
  assertEquals(
    persistenceFailureCode({
      kind: PERSISTENCE_KIND.saveFailed,
      code: UI_ERROR.storageWriteFailed,
      retriable: true,
    }),
    UI_ERROR.storageWriteFailed,
  );
  assertEquals(
    persistenceFailureCode({
      kind: PERSISTENCE_KIND.clearFailed,
      code: UI_ERROR.storageClearFailed,
    }),
    UI_ERROR.storageClearFailed,
  );
  assertEquals(
    persistenceFailureCode({ kind: PERSISTENCE_KIND.idle }),
    null,
  );
  assertEquals(
    persistenceFailureCode({
      kind: PERSISTENCE_KIND.saving,
      startedAt: "2026-01-01T00:00:00.000Z",
    }),
    null,
  );
});
