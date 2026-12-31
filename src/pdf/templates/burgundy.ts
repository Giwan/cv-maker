import { rgb } from "pdf-lib";
import { SIDEBAR_SIDE } from "../../constants/templates.ts";
import type { TemplatePalette, TemplateTheme } from "../../types/template.ts";
import { CLASSIC_BAND_HEIGHT, CLASSIC_TYPOGRAPHY } from "./classic.ts";

const BURGUNDY = rgb(0.38, 0.11, 0.15);

const BURGUNDY_PALETTE: TemplatePalette = {
  band: BURGUNDY,
  sidebar: rgb(0.94, 0.9, 0.91),
  accent: BURGUNDY,
  ink: rgb(0.16, 0.13, 0.13),
  muted: rgb(0.44, 0.39, 0.39),
  line: rgb(0.85, 0.82, 0.83),
  sidebarRule: rgb(0.5, 0.41, 0.43),
  label: rgb(0.88, 0.81, 0.83),
  onBand: rgb(1, 1, 1),
};

export const BURGUNDY_THEME: TemplateTheme = {
  palette: BURGUNDY_PALETTE,
  sidebarSide: SIDEBAR_SIDE.left,
  bandHeight: CLASSIC_BAND_HEIGHT,
  typography: CLASSIC_TYPOGRAPHY,
};
