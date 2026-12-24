import { ARROW_KEY } from "./ui.ts";

export const SHORTCUT_ACTION = {
  nextStep: "nextStep",
  previousStep: "previousStep",
  saveDraft: "saveDraft",
  exportPdf: "exportPdf",
  help: "help",
} as const;

export const SHORTCUT_EVENT_KEY = {
  nextStep: ARROW_KEY.right,
  previousStep: ARROW_KEY.left,
  saveDraft: "s",
  exportPdf: "e",
  help: "?",
} as const;

export const SHORTCUT_DISPLAY_KEY = {
  nextStep: "→",
  previousStep: "←",
  saveDraft: "S",
  exportPdf: "E",
  help: "?",
} as const;

export const SHORTCUT_MODIFIER_LABEL = "Ctrl+Alt";
