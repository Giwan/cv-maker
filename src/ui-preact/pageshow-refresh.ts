import { PAGE_SHOW } from "../constants/lifecycle.ts";
import type {
  PageShowEvent,
  PageShowEventTarget,
} from "../types/ui/lifecycle.ts";

export function registerPageShowRefresh(
  target: PageShowEventTarget,
  refresh: () => Promise<void> | void,
): () => void {
  const listener = (event: PageShowEvent) => {
    if (event.persisted) void refresh();
  };
  target.addEventListener(PAGE_SHOW, listener);
  return () => target.removeEventListener(PAGE_SHOW, listener);
}
