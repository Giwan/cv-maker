import { SIDEBAR_SIDE } from "../../constants/templates.ts";
import type { TemplateTheme } from "../../types/template.ts";
import { BURGUNDY_THEME } from "./burgundy.ts";

export const BURGUNDY_RIGHT_THEME: TemplateTheme = {
  ...BURGUNDY_THEME,
  sidebarSide: SIDEBAR_SIDE.right,
};
