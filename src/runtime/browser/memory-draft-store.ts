import type {
  BrowserDraftStore,
  LoadedStoredDraft,
  StoredDraft,
  StoredDraftSummary,
  StoredPhoto,
} from "../../types/browser-storage.ts";
import { isPresent } from "../../guards.ts";

function copyValue<T>(value: T): T {
  return structuredClone(value);
}

function copyPhoto(photo: StoredPhoto | null): StoredPhoto | null {
  return isPresent(photo) ? copyValue(photo) : null;
}

function summaryOf(draft: StoredDraft): StoredDraftSummary {
  return {
    draftId: draft.draftId,
    questionSetId: draft.concept.questions.id,
    questionSetVersion: draft.concept.questions.version,
    createdAt: draft.concept.meta.createdAt,
    updatedAt: draft.concept.meta.updatedAt,
    hasPhoto: isPresent(draft.photoRef),
    answerCount: Object.keys(draft.concept.answers).length,
    storageSchemaVersion: draft.storageSchemaVersion,
  };
}

function newestFirst(
  left: StoredDraftSummary,
  right: StoredDraftSummary,
): number {
  return right.updatedAt.localeCompare(left.updatedAt);
}

export function createMemoryDraftStore(): BrowserDraftStore {
  const drafts = new Map<string, StoredDraft>();
  const photos = new Map<string, StoredPhoto>();

  return {
    listDrafts: () => {
      const summaries = [...drafts.values()].map(summaryOf);
      summaries.sort(newestFirst);
      return Promise.resolve(summaries);
    },
    loadDraft: (draftId) => {
      const draft = drafts.get(draftId);
      if (!isPresent(draft)) return Promise.resolve(null);
      const loaded: LoadedStoredDraft = {
        draft: copyValue(draft),
        photo: copyPhoto(photos.get(draftId) ?? null),
      };
      return Promise.resolve(loaded);
    },
    saveDraft: (draft, photo) => {
      drafts.set(draft.draftId, copyValue(draft));
      if (isPresent(photo)) {
        photos.set(draft.draftId, copyValue(photo));
      } else {
        photos.delete(draft.draftId);
      }
      return Promise.resolve();
    },
    clearDraft: (draftId) => {
      drafts.delete(draftId);
      photos.delete(draftId);
      return Promise.resolve();
    },
  };
}
