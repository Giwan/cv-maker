import { useEffect, useRef, useState } from "preact/hooks";
import type { RefObject } from "preact";
import { isPresent } from "../guards.ts";
import type { ObjectUrls } from "../types/application.ts";
import type {
  LivePreviewStatus,
  LivePreviewStatusOptions,
  LivePreviewStatusSetter,
} from "../types/ui/preview.ts";
import {
  EMPTY_LIVE_PREVIEW_STATUS,
  renderableConcept,
} from "./live-preview-status.ts";
import { scheduleLivePreviewRender } from "./live-preview-render.ts";
import { releaseHeldObjectUrl } from "./object-urls.ts";

function clearLivePreview(
  urls: ObjectUrls,
  objectUrlRef: RefObject<string>,
  setStatus: LivePreviewStatusSetter,
): void {
  releaseHeldObjectUrl(urls, objectUrlRef);
  setStatus(EMPTY_LIVE_PREVIEW_STATUS);
}

function useHeldObjectUrlRelease(
  urls: ObjectUrls,
  objectUrlRef: RefObject<string>,
): void {
  useEffect(() => {
    return () => releaseHeldObjectUrl(urls, objectUrlRef);
  }, [urls]);
}

export function useLivePreviewStatus(
  { active, concept, preview, scheduler }: LivePreviewStatusOptions,
): LivePreviewStatus {
  const [status, setStatus] = useState<LivePreviewStatus>(
    EMPTY_LIVE_PREVIEW_STATUS,
  );
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const renderable = renderableConcept(active, concept);
    if (!isPresent(renderable)) {
      clearLivePreview(preview.urls, objectUrlRef, setStatus);
      return;
    }
    return scheduleLivePreviewRender({
      concept: renderable,
      preview,
      objectUrlRef,
      setStatus,
      scheduler,
    });
  }, [active, concept, preview, scheduler]);

  useHeldObjectUrlRelease(preview.urls, objectUrlRef);
  return status;
}
