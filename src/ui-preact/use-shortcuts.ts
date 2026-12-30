import { useEffect, useRef } from "preact/hooks";
import { DOM_EVENT } from "../constants/dom-events.ts";
import { isPresent } from "../guards.ts";
import type {
  ShortcutContext,
  ShortcutHandlers,
  ShortcutKeyInput,
} from "../types/ui/shortcuts.ts";
import { shortcutActionFor } from "./shortcuts.ts";

const EDITABLE_TARGET_SELECTOR = "input, textarea, select, [contenteditable]";

function isEditableTarget(target: EventTarget | null): boolean {
  const element = target as Element | null;
  return isPresent(element) && typeof element.matches === "function" &&
    element.matches(EDITABLE_TARGET_SELECTOR);
}

function shortcutInputFromEvent(event: KeyboardEvent): ShortcutKeyInput {
  return {
    key: event.key,
    code: event.code,
    ctrlKey: event.ctrlKey,
    altKey: event.altKey,
    metaKey: event.metaKey,
    typing: isEditableTarget(event.target),
  };
}

export function useShortcuts(
  handlers: ShortcutHandlers,
  context: ShortcutContext,
): void {
  const latest = useRef({ handlers, context });
  useEffect(() => {
    latest.current = { handlers, context };
  });
  useEffect(() => {
    const host = document.body;
    if (!isPresent(host)) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const action = shortcutActionFor(
        shortcutInputFromEvent(event),
        latest.current.context,
      );
      if (!isPresent(action)) return;
      event.preventDefault();
      latest.current.handlers[action]();
    };
    host.addEventListener(DOM_EVENT.keydown, onKeyDown);
    return () => host.removeEventListener(DOM_EVENT.keydown, onKeyDown);
  }, []);
}
