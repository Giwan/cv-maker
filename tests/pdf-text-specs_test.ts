import { assertEquals } from "./assert.ts";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { DRAW_KIND, FONT_ROLE } from "../src/constants/pdf.ts";
import { rightAlignedText, wrappedTextBlock } from "../src/pdf/text-specs.ts";
import { CLASSIC_THEME } from "../src/pdf/templates/classic.ts";
import type { Fonts } from "../src/types/pdf.ts";

async function standardFonts(): Promise<Fonts> {
  const doc = await PDFDocument.create();
  return {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
  };
}

const { palette } = CLASSIC_THEME;

Deno.test("wrappedTextBlock legt elke regel een regelhoogte lager", async () => {
  const fonts = await standardFonts();
  const block = wrappedTextBlock(
    { value: "one two three", x: 10, y: 100, maxWidth: 30 },
    fonts,
    CLASSIC_THEME,
  );
  assertEquals(block.specs.map((spec) => spec.kind), [
    DRAW_KIND.text,
    DRAW_KIND.text,
    DRAW_KIND.text,
  ]);
  assertEquals(block.specs[0], {
    kind: DRAW_KIND.text,
    value: "one",
    x: 10,
    y: 100,
    size: 9,
    font: FONT_ROLE.regular,
    color: palette.ink,
  });
  const lineHeight = 9 * 1.42;
  assertEquals(block.nextY, 100 - lineHeight - lineHeight - lineHeight);
});

Deno.test("wrappedTextBlock neemt lettertype, kleur en grootte over", async () => {
  const fonts = await standardFonts();
  const block = wrappedTextBlock(
    {
      value: "Manager",
      x: 0,
      y: 50,
      maxWidth: 400,
      size: 8,
      font: FONT_ROLE.italic,
      color: palette.muted,
    },
    fonts,
    CLASSIC_THEME,
  );
  assertEquals(block.specs, [{
    kind: DRAW_KIND.text,
    value: "Manager",
    x: 0,
    y: 50,
    size: 8,
    font: FONT_ROLE.italic,
    color: palette.muted,
  }]);
});

Deno.test("rightAlignedText eindigt op de rechterrand", async () => {
  const fonts = await standardFonts();
  const spec = rightAlignedText(
    { value: "2021", x: 200, width: 100, y: 300 },
    fonts,
    CLASSIC_THEME,
  );
  const width = fonts.regular.widthOfTextAtSize("2021", 8);
  assertEquals(spec, {
    kind: DRAW_KIND.text,
    value: "2021",
    x: 300 - width,
    y: 301,
    size: 8,
    font: FONT_ROLE.regular,
    color: palette.muted,
  });
});
