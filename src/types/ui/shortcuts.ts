import type { SHORTCUT_ACTION } from "../../constants/shortcuts.ts";

export type ShortcutAction =
  (typeof SHORTCUT_ACTION)[keyof typeof SHORTCUT_ACTION];

export interface ShortcutKeyInput {
  key: string;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  typing: boolean;
}

export interface ShortcutContext {
  canGoNext: boolean;
  canGoPrevious: boolean;
  canSave: boolean;
  canExport: boolean;
}

export interface ShortcutHandlers {
  nextStep(): void;
  previousStep(): void;
  saveDraft(): void;
  exportPdf(): void;
  help(): void;
}

export interface SidebarShortcutsProps {
  onOpen(): void;
}

export interface ShortcutsDialogProps {
  onClose(): void;
}

export interface ShortcutHelpRowProps {
  action: ShortcutAction;
}
