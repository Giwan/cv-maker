export const PREVIEW_STATE = {
  idle: "idle",
  rendering: "rendering",
  ready: "ready",
  failed: "failed",
} as const;

export const PREVIEW_RAIL_DEBOUNCE_MS = 500;

export const PREVIEW_RAIL_WIDE_QUERY = "(min-width: 1280px)";

export const PREVIEW_RAIL_ID = "live-preview";
