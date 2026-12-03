import { useState } from "preact/hooks";
import type { LocalMirror } from "../types/ui/fields.ts";

export function useLocalMirror<T>(
  incoming: T,
  equal: (left: T, right: T) => boolean,
): LocalMirror<T> {
  const [state, setState] = useState<{ reported: T; local: T }>({
    reported: incoming,
    local: incoming,
  });
  const local = equal(state.reported, incoming) ? state.local : incoming;
  const update = (nextLocal: T, reported: T) =>
    setState({ reported, local: nextLocal });
  return { local, update };
}

export function sameText(left: string, right: string): boolean {
  return left === right;
}
