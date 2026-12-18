import { POWERSHELL_COMMAND } from "./command.ts";

export const SAVE_DIALOG_COMMAND = {
  macos: "osascript",
  windows: POWERSHELL_COMMAND,
} as const;

export const SAVE_DIALOG_ENV = {
  suggestedName: "CV_MAKER_SAVE_NAME",
  downloadsDirectory: "CV_MAKER_DOWNLOADS",
} as const;

export const SAVE_DIALOG_CANCELLED = "__CV_SAVE_CANCELLED__";
