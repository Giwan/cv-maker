import { DRAW_KIND, FONT_ROLE } from "../constants/pdf.ts";
import type {
  CircleSpec,
  EntryTitleRequest,
  Point,
  SectionTitleRequest,
  SpecBlock,
  TextSpec,
} from "../types/pdf.ts";
import type { TemplateTheme } from "../types/template.ts";

const TITLE_RULE_DROP = 11;

const TITLE_CONTENT_GAP = 15;

const TITLE_RULE_THICKNESS = 0.7;

const BULLET_INSET = 4;

const BULLET_RISE = 2.5;

const BULLET_RADIUS = 1.6;

export function sectionTitleBlock(
  { title, x, width, y, ruleColor }: SectionTitleRequest,
  theme: TemplateTheme,
): SpecBlock {
  const ruleY = y - TITLE_RULE_DROP;
  return {
    specs: [
      {
        kind: DRAW_KIND.text,
        value: title.toUpperCase(),
        x,
        y,
        size: theme.typography.sectionTitle,
        font: FONT_ROLE.bold,
        color: theme.palette.accent,
      },
      {
        kind: DRAW_KIND.line,
        start: { x, y: ruleY },
        end: { x: x + width, y: ruleY },
        thickness: TITLE_RULE_THICKNESS,
        color: ruleColor ?? theme.palette.line,
      },
    ],
    nextY: ruleY - TITLE_CONTENT_GAP,
  };
}

export function bulletDot({ x, y }: Point, theme: TemplateTheme): CircleSpec {
  return {
    kind: DRAW_KIND.circle,
    x: x + BULLET_INSET,
    y: y + BULLET_RISE,
    size: BULLET_RADIUS,
    color: theme.palette.accent,
  };
}

export function entryTitleText(
  { title, x, y }: EntryTitleRequest,
  theme: TemplateTheme,
): TextSpec {
  return {
    kind: DRAW_KIND.text,
    value: title,
    x,
    y,
    size: theme.typography.entryTitle,
    font: FONT_ROLE.bold,
    color: theme.palette.ink,
  };
}
