export const BROWSER_STORAGE_SCHEMA_VERSION = 2;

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

export const INDEXEDDB_UNAVAILABLE =
  "IndexedDB is niet beschikbaar in deze browser.";
export const STORAGE_WRITE_FAILED = "Opslaan op dit apparaat is niet gelukt.";
export const STORAGE_CLEAR_FAILED =
  "Verwijderen van de opgeslagen kopie is niet gelukt.";
export const WRITE_OWNERSHIP_LOST =
  "Dit tabblad is geen actieve schrijver meer.";
export const ACTIVE_DRAFT_DISCARD_ERROR =
  "Het actieve concept kan niet via de startlijst worden verwijderd.";
