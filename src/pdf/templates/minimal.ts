import { rgb } from "pdf-lib";
import { SIDEBAR_SIDE } from "../../constants/templates.ts";
import type { TemplatePalette, TemplateTheme } from "../../types/template.ts";
import { CLASSIC_TYPOGRAPHY } from "./classic.ts";

const CHARCOAL = rgb(0.33, 0.31, 0.28);

const INK = rgb(0.17, 0.16, 0.15);

const MINIMAL_PALETTE: TemplatePalette = {
  band: rgb(0.95, 0.93, 0.89),
  sidebar: rgb(0.92, 0.9, 0.86),
  accent: CHARCOAL,
  ink: INK,
  muted: rgb(0.45, 0.43, 0.4),
  line: rgb(0.84, 0.82, 0.78),
  sidebarRule: rgb(0.55, 0.53, 0.48),
  label: rgb(0.38, 0.36, 0.32),
  onBand: INK,
};

export const MINIMAL_THEME: TemplateTheme = {
  palette: MINIMAL_PALETTE,
  sidebarSide: SIDEBAR_SIDE.left,
  bandHeight: 96,
  typography: CLASSIC_TYPOGRAPHY,
};
