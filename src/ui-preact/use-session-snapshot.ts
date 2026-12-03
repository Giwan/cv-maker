import { useEffect, useState } from "preact/hooks";
import type {
  SessionController,
  SessionSnapshot,
} from "../types/application.ts";

export function useSessionSnapshot(
  controller: SessionController,
): SessionSnapshot {
  const [snapshot, setSnapshot] = useState(() => controller.snapshot());
  useEffect(() => controller.subscribe(setSnapshot), [controller]);
  return snapshot;
}
