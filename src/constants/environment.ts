export const ENV_VAR = {
  home: "HOME",
  userProfile: "USERPROFILE",
  appData: "APPDATA",
  xdgDataHome: "XDG_DATA_HOME",
  dataDir: "CV_MAKER_DATA_DIR",
  exportDir: "CV_MAKER_EXPORT_DIR",
  selftest: "CV_SELFTEST",
  uiProbe: "CV_UI_PROBE",
  denoDir: "DENO_DIR",
  serveAddress: "DENO_SERVE_ADDRESS",
  probeHarnessUrl: "CV_PROBE_HARNESS_URL",
} as const;

export const SELFTEST_ENABLED = "1";

export const API_PATH = "/api";

export const HTTP_METHOD = { get: "GET", post: "POST" } as const;
