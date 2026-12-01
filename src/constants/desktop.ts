export const DIAGNOSTIC_STATUS = {
  pass: "GESLAAGD",
  fail: "AFWIJKING",
  skipped: "NIET GECONTROLEERD",
  warning: "WAARSCHUWING",
} as const;

export const DESKTOP_CHECK = {
  timeoutMs: 60000,
  pollMs: 500,
  toolTimeoutMs: 30000,
  stopTimeoutMs: 5000,
  negativeFlag: "--negative-alias",
} as const;
