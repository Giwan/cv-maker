import type { LifecycleEventTarget } from "../types/ui/lifecycle.ts";

const BEFORE_UNLOAD = "beforeunload";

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
