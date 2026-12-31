import { rgb } from "pdf-lib";
import { SIDEBAR_SIDE } from "../../constants/templates.ts";
import type { TemplatePalette, TemplateTheme } from "../../types/template.ts";
import { CLASSIC_BAND_HEIGHT, CLASSIC_TYPOGRAPHY } from "./classic.ts";

const FOREST = rgb(0.12, 0.28, 0.16);

const FOREST_PALETTE: TemplatePalette = {
  band: FOREST,
  sidebar: rgb(0.92, 0.95, 0.92),
  accent: FOREST,
  ink: rgb(0.13, 0.16, 0.13),
  muted: rgb(0.42, 0.46, 0.42),
  line: rgb(0.84, 0.87, 0.84),
  sidebarRule: rgb(0.45, 0.55, 0.46),
  label: rgb(0.79, 0.88, 0.8),
  onBand: rgb(1, 1, 1),
};

export const FOREST_THEME: TemplateTheme = {
  palette: FOREST_PALETTE,
  sidebarSide: SIDEBAR_SIDE.left,
  bandHeight: CLASSIC_BAND_HEIGHT,
  typography: CLASSIC_TYPOGRAPHY,
};
