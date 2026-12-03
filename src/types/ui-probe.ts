import type { SessionController } from "./application.ts";

export interface SessionProbeProps {
  controller: SessionController;
}

export interface SummaryFieldProps {
  qid: string;
  label: string;
  placeholder?: string;
  value: string;
  onAnswer: (qid: string, value: string) => void;
}
