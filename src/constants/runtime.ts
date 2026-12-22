export const RUNTIME_KIND = {
  browser: "browser",
  desktop: "desktop",
} as const;

export const DESKTOP_REQUIRED_BINDINGS = [
  "saveConcept",
  "loadState",
  "clearConcept",
  "closeApp",
  "setUiLocale",
] as const;
