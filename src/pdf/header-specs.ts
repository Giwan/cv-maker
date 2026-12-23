import { DRAW_KIND, FONT_ROLE } from "../constants/pdf.ts";
import { hasContent } from "../guards.ts";
import type { HeaderStyle, RectangleSpec, TextSpec } from "../types/pdf.ts";
import type { TemplateTheme } from "../types/template.ts";
import { isFullHeader } from "./header-style.ts";
import {
  bandRect,
  contentTop,
  headerText,
  sidebarColumn,
  sidebarRect,
  SLIM_BAND_HEIGHT,
  SLIM_CONTENT_GAP,
  SLIM_NAME_DROP,
} from "./layout.ts";
import { A4 } from "./theme.ts";

export function bandHeightFor(
  style: HeaderStyle,
  theme: TemplateTheme,
): number {
  return isFullHeader(style) ? theme.bandHeight : SLIM_BAND_HEIGHT;
}

export function sidebarSpec(
  theme: TemplateTheme,
  bandHeight: number,
): RectangleSpec {
  return {
    kind: DRAW_KIND.rectangle,
    ...sidebarRect(theme, bandHeight),
    color: theme.palette.sidebar,
  };
}

export function bandSpec(
  theme: TemplateTheme,
  bandHeight: number,
): RectangleSpec {
  return {
    kind: DRAW_KIND.rectangle,
    ...bandRect(bandHeight),
    color: theme.palette.band,
  };
}

function headerNameText(name: string, theme: TemplateTheme): TextSpec {
  const { x, nameY } = headerText(theme);
  return {
    kind: DRAW_KIND.text,
    value: name.toUpperCase(),
    x,
    y: nameY,
    size: theme.typography.headerName,
    font: FONT_ROLE.bold,
    color: theme.palette.onBand,
  };
}

function headerTitleText(label: string, theme: TemplateTheme): TextSpec {
  const { x, titleY } = headerText(theme);
  return {
    kind: DRAW_KIND.text,
    value: label.toUpperCase(),
    x,
    y: titleY,
    size: theme.typography.headerTitle,
    font: FONT_ROLE.regular,
    color: theme.palette.label,
  };
}

export function fullHeaderTexts(
  name: string,
  label: string,
  theme: TemplateTheme,
): TextSpec[] {
  const nameText = headerNameText(name, theme);
  return hasContent(label)
    ? [nameText, headerTitleText(label, theme)]
    : [nameText];
}

export function slimHeaderText(name: string, theme: TemplateTheme): TextSpec {
  return {
    kind: DRAW_KIND.text,
    value: name,
    x: sidebarColumn(theme).x,
    y: A4.height - SLIM_NAME_DROP,
    size: theme.typography.slimName,
    font: FONT_ROLE.bold,
    color: theme.palette.onBand,
  };
}

export function pageChromeContentTop(
  style: HeaderStyle,
  theme: TemplateTheme,
): number {
  return isFullHeader(style)
    ? contentTop(theme)
    : A4.height - SLIM_BAND_HEIGHT - SLIM_CONTENT_GAP;
}
