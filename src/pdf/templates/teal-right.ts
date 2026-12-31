import { SIDEBAR_SIDE } from "../../constants/templates.ts";
import type { TemplateTheme } from "../../types/template.ts";
import { TEAL_THEME } from "./teal.ts";

export const TEAL_RIGHT_THEME: TemplateTheme = {
  ...TEAL_THEME,
  sidebarSide: SIDEBAR_SIDE.right,
};
