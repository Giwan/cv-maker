import type { RGB } from "pdf-lib";
import { DRAW_KIND } from "../constants/pdf.ts";
import type { CircleSpec, Column, LevelDotsRequest } from "../types/pdf.ts";
import type { TemplateTheme } from "../types/template.ts";

const DOT_COUNT = 5;

const DOT_SPACING = 11;

const DOT_RADIUS = 2.6;

const DOT_RIGHT_INSET = 10;

function isFilledDot(index: number, level: number): boolean {
  return index < level;
}

function dotColor(index: number, level: number, theme: TemplateTheme): RGB {
  return isFilledDot(index, level) ? theme.palette.accent : theme.palette.line;
}

function dotX(index: number, column: Column): number {
  const lastDotX = column.x + column.width - DOT_RIGHT_INSET;
  return lastDotX - (DOT_COUNT - 1 - index) * DOT_SPACING;
}

export function levelDots(
  { level, column, y }: LevelDotsRequest,
  theme: TemplateTheme,
): CircleSpec[] {
  return Array.from({ length: DOT_COUNT }, (_, index) => ({
    kind: DRAW_KIND.circle,
    x: dotX(index, column),
    y,
    size: DOT_RADIUS,
    color: dotColor(index, level, theme),
  }));
}
