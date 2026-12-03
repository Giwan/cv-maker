export interface HarnessRound {
  phase: string;
  value?: string;
  active?: boolean;
  diag?: string;
}

export interface HarnessOutcome {
  ok: boolean;
  state: HarnessRound;
  reason?: string;
}
