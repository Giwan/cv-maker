import { MIME_PDF } from "../constants/media.ts";
import { PREVIEW_RAIL_DEBOUNCE_MS } from "../constants/preview.ts";
import { errorText } from "../locales.ts";
import { systemScheduler } from "../scheduler.ts";
import type { TimeoutScheduler } from "../types/application.ts";
import type { LivePreviewRenderContext } from "../types/ui/preview.ts";
import { adoptHeldObjectUrl } from "./object-urls.ts";
import {
  failedLivePreviewStatus,
  pendingLivePreviewStatus,
  readyLivePreviewStatus,
} from "./live-preview-status.ts";

function createCancellation() {
  let cancelled = false;
  return {
    cancel: () => {
      cancelled = true;
    },
    isCancelled: () => cancelled,
  };
}

const fallbackScheduler = systemScheduler();

function schedulerOf(context: LivePreviewRenderContext): TimeoutScheduler {
  return context.scheduler ?? fallbackScheduler;
}

function adoptRenderedPreview(
  context: LivePreviewRenderContext,
  bytes: Uint8Array,
  isCancelled: () => boolean,
): void {
  if (isCancelled()) return;
  const objectUrl = context.preview.urls.create(bytes, MIME_PDF);
  adoptHeldObjectUrl(context.preview.urls, context.objectUrlRef, objectUrl);
  context.setStatus(readyLivePreviewStatus(objectUrl));
}

function markRenderFailed(
  context: LivePreviewRenderContext,
  cause: unknown,
): void {
  context.setStatus((current) =>
    failedLivePreviewStatus(current, errorText(cause, context.strings()))
  );
}

async function renderLivePreview(
  context: LivePreviewRenderContext,
  isCancelled: () => boolean,
): Promise<void> {
  try {
    const result = await context.preview.port.render(context.concept);
    adoptRenderedPreview(context, result.bytes, isCancelled);
  } catch (cause) {
    if (!isCancelled()) markRenderFailed(context, cause);
  }
}

export function scheduleLivePreviewRender(
  context: LivePreviewRenderContext,
): () => void {
  const cancellation = createCancellation();
  const scheduler = schedulerOf(context);
  context.setStatus(pendingLivePreviewStatus);
  const timer = scheduler.setTimeout(() => {
    void renderLivePreview(context, cancellation.isCancelled);
  }, PREVIEW_RAIL_DEBOUNCE_MS);
  return () => {
    cancellation.cancel();
    scheduler.clearTimeout(timer);
  };
}
