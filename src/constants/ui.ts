import { APP_NAME } from "./app.ts";

export const APP_ROOT_ID = "app";

export const APP_MAIN_ID = "app-main";

export const APP_BRAND_LABEL = APP_NAME;

export const UI_CLASS = {
  questionCard: "question-card",
  groupAdd: "group-add",
  listenButton: "listen-button",
  groupInstance: "group-instance",
  groupInstanceHead: "group-instance-head",
  textareaField: "textarea-field",
  selectControl: "select-control",
  quickAdd: "quick-add",
  quickAddLabel: "quick-add__label",
  quickAddSuggestion: "quick-add__suggestion",
  quickAddSuggestions: "quick-add__suggestions",
  yesNoSwitch: "yes-no-switch",
  yesNoSwitchTrack: "yes-no-switch__track",
  groupRows: "group-rows",
  notice: "notice",
  noticeOk: "notice--ok",
  progressFill: "topbar-progress__fill",
  appTopbar: "app-topbar",
  appTopbarWorkspace: "app-topbar--workspace",
  appTopbarPreviewOpen: "app-topbar--preview-open",
  railStep: "rail-step",
  railStepCurrent: "rail-step--current",
  screenTitle: "screen-title",
  visuallyHidden: "visually-hidden",
} as const;

export const BUTTON_TYPE = {
  button: "button",
  submit: "submit",
} as const;

export const BUTTON_CLASS = {
  text: "text-button",
  filled: "filled-button",
  outlined: "outlined-button",
} as const;

export const SHELL_NARROW_QUERY = "(max-width: 56.25em)";

export const TOAST_KIND = {
  info: "info",
  ok: "ok",
  error: "error",
} as const;

export const ARIA_ROLE = {
  alert: "alert",
  dialog: "dialog",
  group: "group",
  list: "list",
  progressbar: "progressbar",
  radiogroup: "radiogroup",
  region: "region",
  separator: "separator",
  status: "status",
} as const;

export const HEADING_TAG = {
  card: "h2",
  groupChild: "h3",
} as const;

export const ARIA_ORIENTATION = {
  horizontal: "horizontal",
  vertical: "vertical",
} as const;

export const ARROW_KEY = {
  left: "ArrowLeft",
  right: "ArrowRight",
} as const;

export const FALLBACK_VIEWPORT_WIDTH_PX = 1280;

export const DIALOG_KEY = {
  escape: "Escape",
  tab: "Tab",
} as const;
