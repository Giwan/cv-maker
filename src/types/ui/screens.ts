import type { SCREEN } from "../../constants/screens.ts";

export type ProbeScreen =
  | typeof SCREEN.loading
  | typeof SCREEN.start
  | typeof SCREEN.wizard
  | typeof SCREEN.done
  | typeof SCREEN.shutdown
  | typeof SCREEN.bootError;
