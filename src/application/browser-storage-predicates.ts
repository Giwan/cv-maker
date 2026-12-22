import {
  PERSISTENCE_FAILURE_KINDS,
  STORAGE_MODE,
} from "../constants/browser-storage.ts";
import type {
  BrowserStorageState,
  FailedPersistenceStatus,
  PersistenceKind,
  PersistenceStatus,
  StorageMode,
} from "../types/browser-storage.ts";
import type { UiErrorCode } from "../types/errors.ts";

const failureKinds: readonly PersistenceKind[] = PERSISTENCE_FAILURE_KINDS;

export function isRememberedStorageMode(
  mode: StorageMode | null | undefined,
): boolean {
  return mode === STORAGE_MODE.remembered;
}

export function isMemoryOnlyStorage(
  persistentByDefault: boolean,
  state: BrowserStorageState | null,
): boolean {
  return !persistentByDefault && !isRememberedStorageMode(state?.storageMode);
}

export function isFailedPersistence(
  status: PersistenceStatus,
): status is FailedPersistenceStatus {
  return failureKinds.includes(status.kind);
}

export function persistenceFailureCode(
  status: PersistenceStatus,
): UiErrorCode | null {
  return isFailedPersistence(status) ? status.code : null;
}
