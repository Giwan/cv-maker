import type { RGB } from "pdf-lib";
import type { SIDEBAR_SIDE, TEMPLATE_ID } from "../constants/templates.ts";
import type { Ctx } from "./pdf.ts";

export type TemplateId = (typeof TEMPLATE_ID)[keyof typeof TEMPLATE_ID];

export type SidebarSide = (typeof SIDEBAR_SIDE)[keyof typeof SIDEBAR_SIDE];

export interface TemplatePalette {
  band: RGB;
  sidebar: RGB;
  accent: RGB;
  ink: RGB;
  muted: RGB;
  line: RGB;
  sidebarRule: RGB;
  label: RGB;
  onBand: RGB;
}

export interface TemplateTypography {
  headerName: number;
  headerTitle: number;
  slimName: number;
  sectionTitle: number;
  entryTitle: number;
}

export interface TemplateTheme {
  palette: TemplatePalette;
  sidebarSide: SidebarSide;
  bandHeight: number;
  typography: TemplateTypography;
}

export type TemplateRenderer = (ctx: Ctx) => void;

export interface Template {
  id: TemplateId;
  theme: TemplateTheme;
  render: TemplateRenderer;
}
