import { hasContent, hasMessage, isPresent } from "../guards.ts";
import type { ConceptFile } from "../types/session.ts";
import type {
  LivePreviewStatus,
  LivePreviewWithError,
} from "../types/ui/preview.ts";

export const EMPTY_LIVE_PREVIEW_STATUS: LivePreviewStatus = {
  objectUrl: null,
  pending: false,
  error: null,
};

function hasRenderableAnswers(
  concept: ConceptFile | null,
): concept is ConceptFile {
  return isPresent(concept) && hasContent(concept.answers);
}

export function renderableConcept(
  active: boolean,
  concept: ConceptFile | null,
): ConceptFile | null {
  if (!active) return null;
  return hasRenderableAnswers(concept) ? concept : null;
}

export function pendingLivePreviewStatus(
  current: LivePreviewStatus,
): LivePreviewStatus {
  return { ...current, pending: true, error: null };
}

export function readyLivePreviewStatus(objectUrl: string): LivePreviewStatus {
  return { objectUrl, pending: false, error: null };
}

export function failedLivePreviewStatus(
  current: LivePreviewStatus,
  error: string,
): LivePreviewStatus {
  return { ...current, pending: false, error };
}

export function hasVisibleLivePreviewError(
  status: LivePreviewStatus,
): boolean {
  return hasMessage(status.error) && !status.pending;
}

export function hasPreviewWithError(
  status: LivePreviewStatus,
): status is LivePreviewWithError {
  return isPresent(status.objectUrl) && hasMessage(status.error);
}
