import type { RefObject } from "preact";

export interface FocusFollowOptions {
  open: boolean;
  triggerRef: RefObject<HTMLElement>;
  panelRef: RefObject<HTMLElement>;
  openTargetRef: RefObject<HTMLElement>;
}

export interface OpenTransition {
  open: boolean;
  wasOpen: boolean;
}

export interface PreviewPanelVisibility {
  overlayOpen: boolean;
  hiddenOnWide: boolean;
}

export interface PreviewPanelView extends PreviewPanelVisibility {
  wide: boolean;
  available: boolean;
}

export interface EscapeCloseOptions {
  active: boolean;
  onClose: () => void;
}

export interface PreviewPanelOptions {
  wide: boolean;
  available: boolean;
}

export interface PreviewPanel {
  open: boolean;
  showToggle: boolean;
  toggle: () => void;
  close: () => void;
  toggleRef: RefObject<HTMLButtonElement>;
  panelRef: RefObject<HTMLElement>;
  closeRef: RefObject<HTMLButtonElement>;
}

export interface StepDrawerOptions {
  narrow: boolean;
  onGoToStep: (stepIndex: number) => void;
}

export interface StepDrawer {
  open: boolean;
  toggle: () => void;
  close: () => void;
  goToStepAndClose: (stepIndex: number) => void;
  toggleRef: RefObject<HTMLButtonElement>;
  closeRef: RefObject<HTMLButtonElement>;
  panelRef: RefObject<HTMLElement>;
}
