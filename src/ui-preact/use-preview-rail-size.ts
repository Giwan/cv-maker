import { useEffect, useRef, useState } from "preact/hooks";
import { DOM_EVENT } from "../constants/dom-events.ts";
import {
  PREVIEW_RAIL_WIDTH_PROPERTY,
  PREVIEW_RAIL_WIDTH_STORAGE_KEY,
} from "../constants/preview.ts";
import { FALLBACK_VIEWPORT_WIDTH_PX } from "../constants/ui.ts";
import { isPresent, orElse } from "../guards.ts";
import type {
  ActivePreviewRailDrag,
  PreviewRailSize,
} from "../types/ui/preview.ts";
import { readLocalItem, writeLocalItem } from "./local-storage.ts";
import {
  clampPreviewRailWidth,
  draggedPreviewRailWidth,
  keyboardPreviewRailWidth,
  previewRailWidth,
  previewRailWidthBounds,
  storedPreviewRailWidth,
} from "./preview-rail-size.ts";

function viewportWidth(): number {
  return orElse(
    (globalThis as { innerWidth?: number }).innerWidth,
    FALLBACK_VIEWPORT_WIDTH_PX,
  );
}

function captureDragPointer(
  element: HTMLDivElement | null,
  pointerId: number,
): void {
  element?.setPointerCapture?.(pointerId);
}

function sharePreviewRailWidth(width: number): void {
  document.documentElement.style.setProperty(
    PREVIEW_RAIL_WIDTH_PROPERTY,
    `${width}px`,
  );
}

function releasePreviewRailWidth(): void {
  document.documentElement.style.removeProperty(PREVIEW_RAIL_WIDTH_PROPERTY);
}

export function usePreviewRailSize(): PreviewRailSize {
  const [preferred, setPreferred] = useState<number | null>(() =>
    storedPreviewRailWidth(readLocalItem(PREVIEW_RAIL_WIDTH_STORAGE_KEY))
  );
  const [viewport, setViewport] = useState(viewportWidth);
  const dragRef = useRef<ActivePreviewRailDrag | null>(null);
  const separatorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onViewportResize = () => setViewport(viewportWidth());
    globalThis.addEventListener(DOM_EVENT.resize, onViewportResize);
    return () =>
      globalThis.removeEventListener(DOM_EVENT.resize, onViewportResize);
  }, []);

  const bounds = previewRailWidthBounds(viewport);
  const width = previewRailWidth({ preferred, viewportWidth: viewport });

  useEffect(() => {
    sharePreviewRailWidth(width);
    return releasePreviewRailWidth;
  }, [width]);

  const commitWidth = (next: number) => {
    const clamped = clampPreviewRailWidth(next, viewportWidth());
    setPreferred(clamped);
    writeLocalItem(PREVIEW_RAIL_WIDTH_STORAGE_KEY, String(clamped));
  };

  const moveResize = (event: PointerEvent) => {
    const drag = dragRef.current;
    if (!isPresent(drag)) return;
    commitWidth(draggedPreviewRailWidth(drag, event.clientX, viewportWidth()));
  };

  const endResize = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!isPresent(drag)) return;
    document.removeEventListener(DOM_EVENT.pointermove, drag.moveResize);
    document.removeEventListener(DOM_EVENT.pointerup, drag.endResize);
    document.removeEventListener(DOM_EVENT.pointercancel, drag.endResize);
  };

  useEffect(() => endResize, []);

  const beginResize = (event: PointerEvent) => {
    if (isPresent(dragRef.current)) return;
    event.preventDefault();
    dragRef.current = {
      startClientX: event.clientX,
      startWidth: width,
      moveResize,
      endResize,
    };
    captureDragPointer(separatorRef.current, event.pointerId);
    document.addEventListener(DOM_EVENT.pointermove, moveResize);
    document.addEventListener(DOM_EVENT.pointerup, endResize);
    document.addEventListener(DOM_EVENT.pointercancel, endResize);
  };

  const resizeKeyDown = (event: KeyboardEvent) => {
    const next = keyboardPreviewRailWidth(width, event.key, viewportWidth());
    if (!isPresent(next)) return;
    event.preventDefault();
    commitWidth(next);
  };

  return {
    width,
    bounds,
    separatorRef,
    beginResize,
    resizeKeyDown,
  };
}
