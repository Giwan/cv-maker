import { rgb } from "pdf-lib";
import { SIDEBAR_SIDE } from "../../constants/templates.ts";
import type {
  TemplatePalette,
  TemplateTheme,
  TemplateTypography,
} from "../../types/template.ts";

const NAVY = rgb(0.12, 0.16, 0.27);

export const CLASSIC_PALETTE: TemplatePalette = {
  band: NAVY,
  sidebar: rgb(0.894, 0.894, 0.894),
  accent: NAVY,
  ink: rgb(0.13, 0.13, 0.14),
  muted: rgb(0.42, 0.42, 0.46),
  line: rgb(0.84, 0.84, 0.87),
  sidebarRule: rgb(0.45, 0.48, 0.53),
  label: rgb(0.82, 0.84, 0.9),
  onBand: rgb(1, 1, 1),
};

export const CLASSIC_BAND_HEIGHT = 118;

export const CLASSIC_TYPOGRAPHY: TemplateTypography = {
  headerName: 22,
  headerTitle: 10,
  slimName: 12,
  sectionTitle: 8.5,
  entryTitle: 10,
};

export const CLASSIC_THEME: TemplateTheme = {
  palette: CLASSIC_PALETTE,
  sidebarSide: SIDEBAR_SIDE.left,
  bandHeight: CLASSIC_BAND_HEIGHT,
  typography: CLASSIC_TYPOGRAPHY,
};
