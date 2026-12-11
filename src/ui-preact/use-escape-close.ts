import { DOM_EVENT } from "../constants/dom-events.ts";
import { useEffect, useRef } from "preact/hooks";
import { DIALOG_KEY } from "../constants/ui.ts";
import type { EscapeCloseOptions } from "../types/ui/panels.ts";

function isEscapeKey(event: KeyboardEvent): boolean {
  return event.key === DIALOG_KEY.escape;
}

function escapeKeyHandler(
  callbackRef: { current: () => void },
): (event: KeyboardEvent) => void {
  return (event: KeyboardEvent) => {
    if (isEscapeKey(event)) callbackRef.current();
  };
}

export function useEscapeClose({ active, onClose }: EscapeCloseOptions): void {
  const callbackRef = useRef(onClose);
  useEffect(() => {
    callbackRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!active) return;
    const onKeyDown = escapeKeyHandler(callbackRef);
    document.addEventListener(DOM_EVENT.keydown, onKeyDown);
    return () => document.removeEventListener(DOM_EVENT.keydown, onKeyDown);
  }, [active]);
}
