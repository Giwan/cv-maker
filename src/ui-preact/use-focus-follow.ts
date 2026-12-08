import { useEffect, useRef } from "preact/hooks";
import { isPresent } from "../guards.ts";
import type { FocusFollowOptions, OpenTransition } from "../types/ui/panels.ts";

function becameOpen({ open, wasOpen }: OpenTransition): boolean {
  return open && !wasOpen;
}

function becameClosed({ open, wasOpen }: OpenTransition): boolean {
  return wasOpen && !open;
}

function focusIsOn(element: HTMLElement | null): boolean {
  return isPresent(element) && document.activeElement === element;
}

function focusIsWithin(panel: HTMLElement | null): boolean {
  const active = document.activeElement;
  return isPresent(panel) && isPresent(active) && panel.contains(active);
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
