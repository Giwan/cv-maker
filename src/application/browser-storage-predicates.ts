import {
  PERSISTENCE_FAILURE_KINDS,
  STORAGE_MODE,
} from "../constants/browser-storage.ts";
import type {
  FailedPersistenceStatus,
  PersistenceKind,
  PersistenceStatus,
  StorageMode,
} from "../types/browser-storage.ts";

const failureKinds: readonly PersistenceKind[] = PERSISTENCE_FAILURE_KINDS;

export function isRememberedStorageMode(
  mode: StorageMode | null | undefined,
): boolean {
  return mode === STORAGE_MODE.remembered;
}

export function isFailedPersistence(
  status: PersistenceStatus,
): status is FailedPersistenceStatus {
  return failureKinds.includes(status.kind);
}

export function persistenceFailureMessage(
  status: PersistenceStatus,
): string | null {
  return isFailedPersistence(status) ? status.message : null;
}
