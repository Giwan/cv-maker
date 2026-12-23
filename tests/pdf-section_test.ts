import { assertEquals } from "./assert.ts";
import { rgb } from "pdf-lib";
import { DRAW_KIND, FONT_ROLE } from "../src/constants/pdf.ts";
import {
  bulletDot,
  entryTitleText,
  sectionTitleBlock,
} from "../src/pdf/section-specs.ts";
import { CLASSIC_THEME } from "../src/pdf/templates/classic.ts";
import { TEAL_THEME } from "../src/pdf/templates/teal.ts";

const { palette, typography } = CLASSIC_THEME;

Deno.test("sectionTitleBlock geeft een kop, een lijn en de volgende y", () => {
  assertEquals(
    sectionTitleBlock(
      { title: "Profile", x: 204, width: 300, y: 700 },
      CLASSIC_THEME,
    ),
    {
      specs: [
        {
          kind: DRAW_KIND.text,
          value: "PROFILE",
          x: 204,
          y: 700,
          size: typography.sectionTitle,
          font: FONT_ROLE.bold,
          color: palette.accent,
        },
        {
          kind: DRAW_KIND.line,
          start: { x: 204, y: 689 },
          end: { x: 504, y: 689 },
          thickness: 0.7,
          color: palette.line,
        },
      ],
      nextY: 674,
    },
  );
});

Deno.test("sectionTitleBlock gebruikt een opgegeven lijnkleur", () => {
  const rule = rgb(0.5, 0.5, 0.5);
  const [, line] = sectionTitleBlock(
    { title: "Skills", x: 20, width: 144, y: 500, ruleColor: rule },
    CLASSIC_THEME,
  ).specs;
  assertEquals(line.color, rule);
});

Deno.test("bulletDot staat links van de tekst in de accentkleur", () => {
  assertEquals(bulletDot({ x: 204, y: 600 }, TEAL_THEME), {
    kind: DRAW_KIND.circle,
    x: 208,
    y: 602.5,
    size: 1.6,
    color: TEAL_THEME.palette.accent,
  });
});

Deno.test("entryTitleText zet de titel vet in inkt", () => {
  assertEquals(
    entryTitleText(
      { title: "Beacule Studio", x: 204, y: 560 },
      CLASSIC_THEME,
    ),
    {
      kind: DRAW_KIND.text,
      value: "Beacule Studio",
      x: 204,
      y: 560,
      size: typography.entryTitle,
      font: FONT_ROLE.bold,
      color: palette.ink,
    },
  );
});
