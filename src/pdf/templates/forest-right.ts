import { SIDEBAR_SIDE } from "../../constants/templates.ts";
import type { TemplateTheme } from "../../types/template.ts";
import { FOREST_THEME } from "./forest.ts";

export const FOREST_RIGHT_THEME: TemplateTheme = {
  ...FOREST_THEME,
  sidebarSide: SIDEBAR_SIDE.right,
};
