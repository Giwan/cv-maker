import { assertEquals } from "./assert.ts";
import { DRAW_KIND } from "../src/constants/pdf.ts";
import { levelDots } from "../src/pdf/level-dots.ts";
import { CLASSIC_THEME } from "../src/pdf/templates/classic.ts";

const { palette } = CLASSIC_THEME;

Deno.test("levelDots tekent vijf stippen die rechts in de kolom eindigen", () => {
  const dots = levelDots(
    { level: 3, column: { x: 20, width: 144 }, y: 300 },
    CLASSIC_THEME,
  );
  assertEquals(dots.map((dot) => dot.x), [110, 121, 132, 143, 154]);
  assertEquals(dots.every((dot) => dot.kind === DRAW_KIND.circle), true);
  assertEquals(dots.every((dot) => dot.y === 300 && dot.size === 2.6), true);
});

Deno.test("levelDots vult zoveel stippen als het niveau", () => {
  const colours = levelDots(
    { level: 2, column: { x: 0, width: 100 }, y: 0 },
    CLASSIC_THEME,
  )
    .map((dot) => dot.color);
  assertEquals(colours, [
    palette.accent,
    palette.accent,
    palette.line,
    palette.line,
    palette.line,
  ]);
});
