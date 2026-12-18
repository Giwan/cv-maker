export const BROWSER_TAB_STATUS = {
  idle: "idle",
  writer: "writer",
  conflict: "conflict",
  browseOnly: "browseOnly",
  handingOver: "handingOver",
  takenOver: "takenOver",
  unsupported: "unsupported",
} as const;

export const BROWSER_TAB_WRITING_STATUSES = [
  BROWSER_TAB_STATUS.writer,
  BROWSER_TAB_STATUS.handingOver,
] as const;

export const BROWSER_TAB_READ_ONLY_STATUSES = [
  BROWSER_TAB_STATUS.handingOver,
  BROWSER_TAB_STATUS.takenOver,
] as const;

export const BROWSER_TAB_MESSAGE = {
  takeover: "takeover",
  released: "released",
} as const;

export const BROWSER_TAB_CHANNEL_NAME = "cv-maker-active-session";
export const BROWSER_TAB_LOCK_NAME = "cv-maker-active-session";
export const BROWSER_TAB_TAKEOVER_ATTEMPTS = 15;
export const BROWSER_TAB_TAKEOVER_DELAY_MS = 100;
