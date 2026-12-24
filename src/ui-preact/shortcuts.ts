import {
  SHORTCUT_ACTION,
  SHORTCUT_DISPLAY_KEY,
  SHORTCUT_EVENT_KEY,
  SHORTCUT_MODIFIER_LABEL,
} from "../constants/shortcuts.ts";
import type {
  ShortcutAction,
  ShortcutContext,
  ShortcutKeyInput,
} from "../types/ui/shortcuts.ts";

const SHORTCUT_CHORDS = [
  SHORTCUT_ACTION.nextStep,
  SHORTCUT_ACTION.previousStep,
  SHORTCUT_ACTION.saveDraft,
  SHORTCUT_ACTION.exportPdf,
] as const;

const ACTION_AVAILABLE: Record<
  ShortcutAction,
  (context: ShortcutContext) => boolean
> = {
  [SHORTCUT_ACTION.nextStep]: (context) => context.canGoNext,
  [SHORTCUT_ACTION.previousStep]: (context) => context.canGoPrevious,
  [SHORTCUT_ACTION.saveDraft]: (context) => context.canSave,
  [SHORTCUT_ACTION.exportPdf]: (context) => context.canExport,
  [SHORTCUT_ACTION.help]: () => true,
};

function isModifiedChord(input: ShortcutKeyInput): boolean {
  return input.ctrlKey && input.altKey;
}

function chordMatches(
  input: ShortcutKeyInput,
  action: ShortcutAction,
): boolean {
  return input.key === SHORTCUT_EVENT_KEY[action] && isModifiedChord(input);
}

function isHelpKey(input: ShortcutKeyInput): boolean {
  return input.key === SHORTCUT_EVENT_KEY.help && !input.ctrlKey &&
    !input.altKey && !input.metaKey;
}

export function shortcutActionFor(
  input: ShortcutKeyInput,
  context: ShortcutContext,
): ShortcutAction | null {
  if (input.typing) return null;
  for (const action of SHORTCUT_CHORDS) {
    if (!chordMatches(input, action)) continue;
    return ACTION_AVAILABLE[action](context) ? action : null;
  }
  return isHelpKey(input) ? SHORTCUT_ACTION.help : null;
}

export function shortcutHelpActions(): readonly ShortcutAction[] {
  return [...SHORTCUT_CHORDS, SHORTCUT_ACTION.help];
}

export function shortcutKeysLabel(action: ShortcutAction): string {
  if (action === SHORTCUT_ACTION.help) {
    return SHORTCUT_DISPLAY_KEY[action];
  }
  return `${SHORTCUT_MODIFIER_LABEL}+${SHORTCUT_DISPLAY_KEY[action]}`;
}
