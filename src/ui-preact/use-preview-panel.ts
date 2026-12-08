import { useEffect, useRef, useState } from "preact/hooks";
import type { PreviewPanel, PreviewPanelOptions } from "../types/ui/panels.ts";
import {
  closedPreviewPanelVisibility,
  INITIAL_PREVIEW_PANEL_VISIBILITY,
  isPreviewPanelOpen,
  isPreviewPanelToggleVisible,
  toggledPreviewPanelVisibility,
} from "./preview-panel-state.ts";
import { useFocusFollow } from "./use-focus-follow.ts";

export function usePreviewPanel(
  { wide, available }: PreviewPanelOptions,
): PreviewPanel {
  const [visibility, setVisibility] = useState(
    INITIAL_PREVIEW_PANEL_VISIBILITY,
  );
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!available) setVisibility(INITIAL_PREVIEW_PANEL_VISIBILITY);
  }, [available]);

  const view = { wide, available, ...visibility };
  const open = isPreviewPanelOpen(view);
  useFocusFollow({
    open,
    triggerRef: toggleRef,
    panelRef,
    openTargetRef: closeRef,
  });

  const toggle = () => {
    setVisibility((current) => toggledPreviewPanelVisibility(current, wide));
  };
  const close = () => {
    setVisibility((current) => closedPreviewPanelVisibility(current, wide));
  };

  return {
    open,
    showToggle: isPreviewPanelToggleVisible(view),
    toggle,
    close,
    toggleRef,
    panelRef,
    closeRef,
  };
}
