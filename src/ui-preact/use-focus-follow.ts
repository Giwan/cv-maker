import { useEffect, useRef } from "preact/hooks";
import type { FocusFollowOptions, OpenTransition } from "../types/ui/panels.ts";
import { focusIsOn, focusIsWithin } from "./dom-focus.ts";

function becameOpen({ open, wasOpen }: OpenTransition): boolean {
  return open && !wasOpen;
}

function becameClosed({ open, wasOpen }: OpenTransition): boolean {
  return wasOpen && !open;
}

export function useFocusFollow(
  { open, triggerRef, panelRef, openTargetRef }: FocusFollowOptions,
): void {
  const wasOpenRef = useRef(open);
  useEffect(() => {
    const wasOpen = wasOpenRef.current;
    wasOpenRef.current = open;
    if (becameOpen({ open, wasOpen }) && focusIsOn(triggerRef.current)) {
      openTargetRef.current?.focus();
    }
    if (becameClosed({ open, wasOpen }) && focusIsWithin(panelRef.current)) {
      triggerRef.current?.focus();
    }
  }, [open]);
}
