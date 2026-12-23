import { assertEquals } from "./assert.ts";
import { rgb } from "pdf-lib";
import { DRAW_KIND, FONT_ROLE, HEADER_STYLE } from "../src/constants/pdf.ts";
import {
  bandSpec,
  fullHeaderTexts,
  pageChromeContentTop,
  sidebarSpec,
  slimHeaderText,
} from "../src/pdf/header-specs.ts";
import { contentTop, headerText, SLIM_BAND_HEIGHT } from "../src/pdf/layout.ts";
import { CLASSIC_THEME } from "../src/pdf/templates/classic.ts";
import { CLASSIC_RIGHT_THEME } from "../src/pdf/templates/classic-right.ts";
import { A4 } from "../src/pdf/theme.ts";
import type { TemplateTheme } from "../src/types/template.ts";

const INK_ON_LIGHT = rgb(0.1, 0.1, 0.1);

const lightBandTheme: TemplateTheme = {
  ...CLASSIC_THEME,
  palette: { ...CLASSIC_THEME.palette, onBand: INK_ON_LIGHT },
};

Deno.test("slimHeaderText zet de naam vet in de zijbalkkolom", () => {
  assertEquals(slimHeaderText("Ada Lovelace", CLASSIC_THEME), {
    kind: DRAW_KIND.text,
    value: "Ada Lovelace",
    x: 20,
    y: A4.height - 27,
    size: CLASSIC_THEME.typography.slimName,
    font: FONT_ROLE.bold,
    color: CLASSIC_THEME.palette.onBand,
  });
});

Deno.test("slimHeaderText volgt de kleur en kant van het thema", () => {
  assertEquals(slimHeaderText("Ada", lightBandTheme).color, INK_ON_LIGHT);
  assertEquals(
    slimHeaderText("Ada", CLASSIC_RIGHT_THEME).x,
    A4.width - 184 + 20,
  );
});

Deno.test("fullHeaderTexts geeft naam en titel in hoofdletters", () => {
  const position = headerText(CLASSIC_THEME);
  assertEquals(fullHeaderTexts("Ada", "Engineer", CLASSIC_THEME), [
    {
      kind: DRAW_KIND.text,
      value: "ADA",
      x: position.x,
      y: position.nameY,
      size: CLASSIC_THEME.typography.headerName,
      font: FONT_ROLE.bold,
      color: CLASSIC_THEME.palette.onBand,
    },
    {
      kind: DRAW_KIND.text,
      value: "ENGINEER",
      x: position.x,
      y: position.titleY,
      size: CLASSIC_THEME.typography.headerTitle,
      font: FONT_ROLE.regular,
      color: CLASSIC_THEME.palette.label,
    },
  ]);
});

Deno.test("fullHeaderTexts laat een lege titel weg", () => {
  assertEquals(fullHeaderTexts("Ada", "", CLASSIC_THEME).length, 1);
});

Deno.test("band en zijbalk krijgen hun themakleur en hoogte", () => {
  assertEquals(bandSpec(CLASSIC_THEME, 118), {
    kind: DRAW_KIND.rectangle,
    x: 0,
    y: A4.height - 118,
    width: A4.width,
    height: 118,
    color: CLASSIC_THEME.palette.band,
  });
  assertEquals(sidebarSpec(CLASSIC_RIGHT_THEME, 42), {
    kind: DRAW_KIND.rectangle,
    x: A4.width - 184,
    y: 0,
    width: 184,
    height: A4.height - 42,
    color: CLASSIC_RIGHT_THEME.palette.sidebar,
  });
});

Deno.test("pageChromeContentTop hangt af van de kopstijl", () => {
  assertEquals(
    pageChromeContentTop(HEADER_STYLE.full, CLASSIC_THEME),
    contentTop(CLASSIC_THEME),
  );
  assertEquals(
    pageChromeContentTop(HEADER_STYLE.slim, CLASSIC_THEME),
    A4.height - SLIM_BAND_HEIGHT - 28,
  );
});
