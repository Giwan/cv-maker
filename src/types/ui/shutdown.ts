export interface ShutdownPort {
  close(clear: boolean): Promise<void>;
}

export interface ShutdownCloseDeps {
  close: (clear: boolean) => Promise<void>;
  clearStoredConcept: () => Promise<void>;
  saveNow?: () => Promise<void>;
  confirmWipe?: (question: string) => boolean;
  confirmQuestion: string;
}

export interface ShutdownCloseResult {
  closed: boolean;
  clear: boolean;
  usedFallback: boolean;
  cause: unknown;
}

export interface ShutdownScreenProps {
  hasAnswers: boolean;
  error: string | null;
  onClose: (clear: boolean) => void;
  onBack: () => void;
}

export interface CloseAppBinding {
  (input: { clear: boolean }): Promise<{ ok: true }>;
}
