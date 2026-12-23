import { DRAW_KIND, FONT_ROLE } from "../constants/pdf.ts";
import type {
  Fonts,
  RightAlignedTextRequest,
  SpecBlock,
  TextSpec,
  WrappedTextRequest,
} from "../types/pdf.ts";
import type { TemplateTheme } from "../types/template.ts";
import { wrap } from "./text-wrap.ts";

const BODY_SIZE = 9;

const LINE_HEIGHT_RATIO = 1.42;

const DATE_SIZE = 8;

const DATE_RISE = 1;

function resolvedWrap(request: WrappedTextRequest, theme: TemplateTheme) {
  const size = request.size ?? BODY_SIZE;
  return {
    size,
    font: request.font ?? FONT_ROLE.regular,
    color: request.color ?? theme.palette.ink,
    lineHeight: request.lineHeight ?? size * LINE_HEIGHT_RATIO,
  };
}

function steppedBaselines(
  start: number,
  step: number,
  count: number,
): number[] {
  const baselines = [start];
  for (let index = 0; index < count; index++) {
    baselines.push(baselines[index] - step);
  }
  return baselines;
}

export function wrappedTextBlock(
  request: WrappedTextRequest,
  fonts: Fonts,
  theme: TemplateTheme,
): SpecBlock {
  const { size, font, color, lineHeight } = resolvedWrap(request, theme);
  const lines = wrap(request.value, fonts[font], size, request.maxWidth);
  const baselines = steppedBaselines(request.y, lineHeight, lines.length);
  const specs: TextSpec[] = lines.map((value, index) => ({
    kind: DRAW_KIND.text,
    value,
    x: request.x,
    y: baselines[index],
    size,
    font,
    color,
  }));
  return { specs, nextY: baselines[lines.length] };
}

export function rightAlignedText(
  request: RightAlignedTextRequest,
  fonts: Fonts,
  theme: TemplateTheme,
): TextSpec {
  const width = fonts.regular.widthOfTextAtSize(request.value, DATE_SIZE);
  return {
    kind: DRAW_KIND.text,
    value: request.value,
    x: request.x + request.width - width,
    y: request.y + DATE_RISE,
    size: DATE_SIZE,
    font: FONT_ROLE.regular,
    color: theme.palette.muted,
  };
}
