import { BEFORE_UNLOAD } from "../constants/lifecycle.ts";
import type { LifecycleEventTarget } from "../types/ui/lifecycle.ts";

export function registerLifecycleFlush(
  target: LifecycleEventTarget,
  saveNow: () => Promise<void>,
): () => void {
  const flush = () => {
    void saveNow();
  };
  target.addEventListener(BEFORE_UNLOAD, flush);
  return () => target.removeEventListener(BEFORE_UNLOAD, flush);
}
