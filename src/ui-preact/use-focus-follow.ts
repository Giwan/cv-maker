import { useEffect, useRef } from "preact/hooks";
import type { FocusFollowOptions, OpenTransition } from "../types/ui/panels.ts";

function becameOpen({ open, wasOpen }: OpenTransition): boolean {
  return open && !wasOpen;
}

function becameClosed({ open, wasOpen }: OpenTransition): boolean {
  return wasOpen && !open;
}

export function useFocusFollow(
  { open, onOpen, onClose }: FocusFollowOptions,
): void {
  const wasOpenRef = useRef(open);
  useEffect(() => {
    const wasOpen = wasOpenRef.current;
    wasOpenRef.current = open;
    if (becameOpen({ open, wasOpen })) onOpen?.current?.focus();
    if (becameClosed({ open, wasOpen })) onClose?.current?.focus();
  }, [open]);
}
