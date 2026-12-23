import { rgb } from "pdf-lib";
import { SIDEBAR_SIDE } from "../../constants/templates.ts";
import type { TemplateTheme } from "../../types/template.ts";
import { CLASSIC_PALETTE, CLASSIC_TYPOGRAPHY } from "./classic.ts";

const TEAL = rgb(0.04, 0.36, 0.38);

export const TEAL_THEME: TemplateTheme = {
  palette: {
    ...CLASSIC_PALETTE,
    band: TEAL,
    accent: TEAL,
    sidebar: rgb(0.925, 0.957, 0.957),
    sidebarRule: rgb(0.55, 0.66, 0.67),
    label: rgb(0.8, 0.92, 0.92),
  },
  sidebarSide: SIDEBAR_SIDE.left,
  bandHeight: 96,
  typography: CLASSIC_TYPOGRAPHY,
};
