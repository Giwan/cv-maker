export const PREVIEW_STATE = {
  idle: "idle",
  rendering: "rendering",
  ready: "ready",
  failed: "failed",
} as const;

export const PREVIEW_RAIL_DEBOUNCE_MS = 500;

export const PREVIEW_RAIL_WIDE_QUERY = "(min-width: 80em)";

export const PREVIEW_RAIL_ID = "live-preview";

export const PREVIEW_RAIL_WIDTH_STORAGE_KEY = "preview-rail-width";

export const PREVIEW_RAIL_WIDTH_PROPERTY = "--preview-rail-width";

export const PREVIEW_RAIL_DEFAULT_WIDTH_PX = 440;

export const PREVIEW_RAIL_MIN_WIDTH_PX = 300;

export const PREVIEW_RAIL_MAX_WIDTH_PX = 720;

export const PREVIEW_RAIL_KEY_STEP_PX = 16;

export const PREVIEW_RAIL_SHELL_RESERVE_PX = 620;
