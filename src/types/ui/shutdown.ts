export interface ShutdownPort {
  close(clear: boolean): Promise<void>;
}

export interface ShutdownCloseDeps {
  close: (clear: boolean) => Promise<void>;
  clearStoredConcept: () => Promise<void>;
  saveNow?: () => Promise<void>;
  confirmWipe?: (question: string) => boolean;
}

export interface ShutdownCloseResult {
  closed: boolean;
  clear: boolean;
  usedFallback: boolean;
  error: string | null;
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
