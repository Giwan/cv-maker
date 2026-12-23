import type { PDFPage } from "pdf-lib";
import type { DrawSpec, Fonts, SpecDrawers } from "../types/pdf.ts";

const DRAWERS: SpecDrawers = {
  text(page, fonts, { value, x, y, size, font, color }) {
    page.drawText(value, { x, y, size, font: fonts[font], color });
  },
  line(page, _fonts, { start, end, thickness, color }) {
    page.drawLine({ start, end, thickness, color });
  },
  circle(page, _fonts, { x, y, size, color }) {
    page.drawCircle({ x, y, size, color });
  },
  rectangle(page, _fonts, { x, y, width, height, color }) {
    page.drawRectangle({ x, y, width, height, color });
  },
};

function drawSpec(page: PDFPage, fonts: Fonts, spec: DrawSpec): void {
  const draw = DRAWERS[spec.kind] as (
    page: PDFPage,
    fonts: Fonts,
    spec: DrawSpec,
  ) => void;
  draw(page, fonts, spec);
}

export function drawSpecs(
  page: PDFPage,
  fonts: Fonts,
  specs: readonly DrawSpec[],
): void {
  for (const spec of specs) drawSpec(page, fonts, spec);
}
