import {
  SHORTCUT_ACTION,
  SHORTCUT_DISPLAY_KEY,
  SHORTCUT_EVENT_CODE,
  SHORTCUT_EVENT_KEY,
  SHORTCUT_MODIFIER_LABEL,
} from "../constants/shortcuts.ts";
import type {
  ShortcutAction,
  ShortcutContext,
  ShortcutKeyInput,
} from "../types/ui/shortcuts.ts";

const KEY_CHORDS = [
  SHORTCUT_ACTION.nextStep,
  SHORTCUT_ACTION.previousStep,
] as const;

const CODE_CHORDS = [
  SHORTCUT_ACTION.addItem,
  SHORTCUT_ACTION.previewToggle,
  SHORTCUT_ACTION.listen,
] as const;

const ACTION_AVAILABLE: Record<
  ShortcutAction,
  (context: ShortcutContext) => boolean
> = {
  [SHORTCUT_ACTION.nextStep]: (context) => context.canGoNext,
  [SHORTCUT_ACTION.previousStep]: (context) => context.canGoPrevious,
  [SHORTCUT_ACTION.addItem]: (context) => context.canAddItem,
  [SHORTCUT_ACTION.previewToggle]: (context) => context.canPreviewToggle,
  [SHORTCUT_ACTION.listen]: (context) => context.canListen,
  [SHORTCUT_ACTION.help]: () => true,
};

function isAltChord(input: ShortcutKeyInput): boolean {
  return input.altKey && !input.ctrlKey && !input.metaKey;
}

function keyChordMatches(
  input: ShortcutKeyInput,
  action: (typeof KEY_CHORDS)[number],
): boolean {
  return input.key === SHORTCUT_EVENT_KEY[action] && isAltChord(input);
}

function codeChordMatches(
  input: ShortcutKeyInput,
  action: (typeof CODE_CHORDS)[number],
): boolean {
  return input.code === SHORTCUT_EVENT_CODE[action] && isAltChord(input);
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
  for (const action of KEY_CHORDS) {
    if (!keyChordMatches(input, action)) continue;
    return ACTION_AVAILABLE[action](context) ? action : null;
  }
  for (const action of CODE_CHORDS) {
    if (!codeChordMatches(input, action)) continue;
    return ACTION_AVAILABLE[action](context) ? action : null;
  }
  return isHelpKey(input) ? SHORTCUT_ACTION.help : null;
}

export function shortcutHelpActions(): readonly ShortcutAction[] {
  return [
    SHORTCUT_ACTION.previousStep,
    SHORTCUT_ACTION.nextStep,
    SHORTCUT_ACTION.addItem,
    SHORTCUT_ACTION.previewToggle,
    SHORTCUT_ACTION.listen,
    SHORTCUT_ACTION.help,
  ];
}

export function shortcutKeysLabel(action: ShortcutAction): string {
  if (action === SHORTCUT_ACTION.help) {
    return SHORTCUT_DISPLAY_KEY[action];
  }
  return `${SHORTCUT_MODIFIER_LABEL}+${SHORTCUT_DISPLAY_KEY[action]}`;
}
