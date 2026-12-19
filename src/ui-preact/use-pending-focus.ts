import { useEffect, useState } from "preact/hooks";
import { hasContent } from "../guards.ts";
import { focusById } from "./dom-focus.ts";

export function usePendingFocus(): (id: string) => void {
  const [pendingFocus, setPendingFocus] = useState("");
  useEffect(() => {
    if (!hasContent(pendingFocus)) return;
    focusById(pendingFocus);
    setPendingFocus("");
  }, [pendingFocus]);
  return setPendingFocus;
}
