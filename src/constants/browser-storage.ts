export const BROWSER_STORAGE_SCHEMA_VERSION = 2;

export const IDB_TRANSACTION_MODE = {
  readonly: "readonly",
  readwrite: "readwrite",
} as const;

export const BROWSER_STORAGE_DATABASE = {
  name: "cv-maker-storage",
  version: 1,
  draftsStore: "drafts",
  photosStore: "photos",
} as const;

export const STORAGE_INTENT = {
  temporary: "temporary",
  remembered: "remembered",
} as const;

export const STORAGE_MODE = {
  temporary: "temporary",
  remembered: "remembered",
} as const;

export const PERSISTENCE_KIND = {
  unavailable: "unavailable",
  idle: "idle",
  saving: "saving",
  saved: "saved",
  saveFailed: "saveFailed",
  clearing: "clearing",
  clearFailed: "clearFailed",
} as const;

export const PERSISTENCE_FAILURE_KINDS = [
  PERSISTENCE_KIND.saveFailed,
  PERSISTENCE_KIND.clearFailed,
] as const;
