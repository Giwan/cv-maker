export interface ProbeRound {
  phase: string;
  value?: string;
  revision?: string;
  presence?: string;
  active?: boolean;
  initialRevision?: string;
}

export interface ProbeHarnessOutcome {
  ok: boolean;
  state: ProbeRound;
  reason?: string;
}
