import { createContext } from "preact";
import { useContext, useEffect, useMemo } from "preact/hooks";
import { readAloudFor, stopSpeaking } from "./speech.ts";
import type {
  ReadAloud,
  ReadAloudProviderProps,
} from "../types/ui/read-aloud.ts";

const FALLBACK_READ_ALOUD: ReadAloud = { speak: () => {} };

export const ReadAloudContext = createContext<ReadAloud>(FALLBACK_READ_ALOUD);

export function useReadAloud(): ReadAloud {
  return useContext(ReadAloudContext);
}

export function ReadAloudProvider({ lang, children }: ReadAloudProviderProps) {
  const value = useMemo(() => readAloudFor(lang), [lang]);
  useEffect(() => () => stopSpeaking(), [lang]);
  return (
    <ReadAloudContext.Provider value={value}>
      {children}
    </ReadAloudContext.Provider>
  );
}
