import { BEFORE_UNLOAD } from "../constants/lifecycle.ts";
import type { UnloadEvent, UnloadEventTarget } from "../types/ui/unload.ts";

function preventUnload(event: UnloadEvent): void {
  event.preventDefault();
  event.returnValue = "";
}

export function registerUnloadGuard(
  target: UnloadEventTarget,
  shouldWarn: () => boolean,
): () => void {
  const guard = (event: UnloadEvent) => {
    if (!shouldWarn()) return;
    preventUnload(event);
  };
  target.addEventListener(BEFORE_UNLOAD, guard);
  return () => target.removeEventListener(BEFORE_UNLOAD, guard);
}
