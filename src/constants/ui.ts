import { APP_NAME } from "./app.ts";

export const APP_ROOT_ID = "app";

export const APP_MAIN_ID = "app-main";

export const APP_BRAND_LABEL = APP_NAME;

export const UI_CLASS = {
  groupAdd: "group-add",
  groupInstance: "group-instance",
  groupInstanceHead: "group-instance-head",
  notice: "notice",
  noticeOk: "notice--ok",
  railStep: "rail-step",
  railStepCurrent: "rail-step--current",
  screenTitle: "screen-title",
  visuallyHidden: "visually-hidden",
} as const;

export const CANCEL_LABEL = "Annuleren";

export const SKIP_LINK_LABEL = "Direct naar de inhoud";

export const SITE_LINK_LABEL = "Terug naar de website";

export const BUTTON_TYPE = {
  button: "button",
  submit: "submit",
} as const;

export const BUTTON_CLASS = {
  text: "text-button",
  filled: "filled-button",
  outlined: "outlined-button",
} as const;

export const SHELL_NARROW_QUERY = "(max-width: 900px)";

export const PREVIEW_TITLE = "Controleer en exporteer";

export const PREVIEW_SUBTITLE = "Dit is precies het bestand dat je opslaat.";

export const TOAST_KIND = {
  info: "info",
  ok: "ok",
  error: "error",
} as const;

export const ARIA_ROLE = {
  alert: "alert",
  dialog: "dialog",
  group: "group",
  progressbar: "progressbar",
  radiogroup: "radiogroup",
  status: "status",
  toolbar: "toolbar",
} as const;

export const DIALOG_KEY = {
  escape: "Escape",
  tab: "Tab",
} as const;
