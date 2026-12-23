import { SIDEBAR_SIDE } from "../../constants/templates.ts";
import type { TemplateTheme } from "../../types/template.ts";

export function isSidebarRight(theme: TemplateTheme): boolean {
  return theme.sidebarSide === SIDEBAR_SIDE.right;
}
