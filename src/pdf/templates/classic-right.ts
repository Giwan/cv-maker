import { SIDEBAR_SIDE } from "../../constants/templates.ts";
import type { TemplateTheme } from "../../types/template.ts";
import { CLASSIC_THEME } from "./classic.ts";

export const CLASSIC_RIGHT_THEME: TemplateTheme = {
  ...CLASSIC_THEME,
  sidebarSide: SIDEBAR_SIDE.right,
};
