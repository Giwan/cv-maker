import { createContext } from "preact";
import { useContext } from "preact/hooks";

export const QuickAddContext = createContext(false);

export function useQuickAddEnabled(): boolean {
  return useContext(QuickAddContext);
}
