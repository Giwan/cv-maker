import { ARROW_KEY } from "./ui.ts";

export const SHORTCUT_ACTION = {
  nextStep: "nextStep",
  previousStep: "previousStep",
  addItem: "addItem",
  previewToggle: "previewToggle",
  listen: "listen",
  help: "help",
} as const;

export const SHORTCUT_EVENT_KEY = {
  nextStep: ARROW_KEY.right,
  previousStep: ARROW_KEY.left,
  help: "?",
} as const;

export const SHORTCUT_EVENT_CODE = {
  addItem: "KeyA",
  previewToggle: "KeyP",
  listen: "KeyL",
} as const;

export const SHORTCUT_DISPLAY_KEY = {
  nextStep: "→",
  previousStep: "←",
  addItem: "A",
  previewToggle: "P",
  listen: "L",
  help: "?",
} as const;

export const SHORTCUT_MODIFIER_LABEL = "Alt";
