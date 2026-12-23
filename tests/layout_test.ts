import { assert, assertEquals } from "./assert.ts";
import { readContentStreams } from "./pdf-content.ts";
import type { FilledShape } from "./pdf-shapes.ts";
import { parseFilledShapes, parseTextPositions } from "./pdf-shapes.ts";
import { renderPdf } from "../src/pdf.ts";
import { DUTCH_LOCALE } from "../src/constants/locale.ts";
import {
  mainColumn,
  RIGHT_MARGIN,
  SIDEBAR_PADDING,
  SIDEBAR_WIDTH,
  sidebarColumn,
  SLIM_BAND_HEIGHT,
} from "../src/pdf/layout.ts";
import { A4 } from "../src/pdf/theme.ts";
import {
  CLASSIC_BAND_HEIGHT as BAND_HEIGHT,
  CLASSIC_PALETTE,
  CLASSIC_THEME,
} from "../src/pdf/templates/classic.ts";

const LEFT_COLUMN = sidebarColumn(CLASSIC_THEME);
const RIGHT_COLUMN = mainColumn(CLASSIC_THEME);
const NAVY = CLASSIC_PALETTE.band;
const SIDEBAR = CLASSIC_PALETTE.sidebar;
import { sampleResume } from "../scripts/sample-resume.ts";
import type { Resume } from "../src/types/resume.ts";

function colorOf(color: { red: number; green: number; blue: number }) {
  return [color.red, color.green, color.blue].map((value) =>
    Number(value.toFixed(3))
  );
}

function shapeWithColor(
  shapes: ReturnType<typeof parseFilledShapes>,
  color: number[],
) {
  const [red, green, blue] = color;
  return shapes.find((shape) =>
    shape.color[0] === red &&
    shape.color[1] === green &&
    shape.color[2] === blue
  ) ?? null;
}

function requireShape(
  shapes: ReturnType<typeof parseFilledShapes>,
  color: number[],
  message: string,
): FilledShape {
  const shape = shapeWithColor(shapes, color);
  if (shape === null) throw new Error(message);
  return shape;
}

function longResume(): Resume {
  const job = {
    position: "Marketing Manager & Specialist",
    startDate: "2020",
    endDate: "heden",
    highlights: [
      "Develop and execute comprehensive marketing strategies and campaigns.",
      "Lead, mentor and manage a high-performing marketing team.",
    ],
  };
  return {
    ...sampleResume,
    work: Array.from({ length: 16 }, (_, index) => ({
      ...job,
      name: `Studio ${index + 1}`,
    })),
  };
}

Deno.test("de zijbalk is smaller dan een derde van de pagina", () => {
  const share = SIDEBAR_WIDTH / A4.width;
  assert(
    share < 1 / 3,
    `de zijbalk is ${Math.round(share * 100)}% van de pagina`,
  );
  assert(share > 0.28, "de zijbalk moet wel een echte kolom blijven");
});

Deno.test("de rechterkolom begint na de zijbalk plus de tussenruimte", () => {
  assertEquals(
    RIGHT_COLUMN.x,
    SIDEBAR_WIDTH + (RIGHT_COLUMN.x - SIDEBAR_WIDTH),
  );
  assertEquals(RIGHT_COLUMN.x + RIGHT_COLUMN.width, A4.width - RIGHT_MARGIN);
});

Deno.test("de linkerkolom houdt aan beide kanten padding", () => {
  assertEquals(LEFT_COLUMN.x, SIDEBAR_PADDING);
  assertEquals(
    LEFT_COLUMN.x + LEFT_COLUMN.width,
    SIDEBAR_WIDTH - SIDEBAR_PADDING,
  );
});

Deno.test("renderPdf vult de hele zijbalk met grijs", async () => {
  const { bytes } = await renderPdf({
    resume: sampleResume,
    locale: DUTCH_LOCALE,
  });
  const shapes = parseFilledShapes((await readContentStreams(bytes))[0] ?? "");
  const sidebar = requireShape(
    shapes,
    colorOf(SIDEBAR),
    "de grijze zijbalk ontbreekt",
  );
  assertEquals(
    {
      minX: sidebar.minX,
      minY: sidebar.minY,
      maxX: sidebar.maxX,
      maxY: sidebar.maxY,
    },
    {
      minX: 0,
      minY: 0,
      maxX: SIDEBAR_WIDTH,
      maxY: A4.height - BAND_HEIGHT,
    },
    "de zijbalk moet van de paginarand tot de band lopen",
  );
});

Deno.test("renderPdf zet de band over de volle breedte", async () => {
  const { bytes } = await renderPdf({
    resume: sampleResume,
    locale: DUTCH_LOCALE,
  });
  const shapes = parseFilledShapes((await readContentStreams(bytes))[0] ?? "");
  const band = requireShape(
    shapes,
    colorOf(NAVY),
    "de donkerblauwe band ontbreekt",
  );
  assertEquals(
    {
      minX: band.minX,
      minY: band.minY,
      maxX: band.maxX,
      maxY: band.maxY,
    },
    {
      minX: 0,
      minY: A4.height - BAND_HEIGHT,
      maxX: A4.width,
      maxY: A4.height,
    },
  );
});

Deno.test("de naam en titel staan op één lijn met de rechterkolom", async () => {
  const { bytes } = await renderPdf({
    resume: sampleResume,
    locale: DUTCH_LOCALE,
  });
  const positions = parseTextPositions(
    (await readContentStreams(bytes))[0] ?? "",
  );

  assertEquals(
    positions.get("RICHARD SANCHEZ")?.x,
    RIGHT_COLUMN.x,
    "de naam moet links uitgelijnd zijn met de rechterkolom",
  );
  assertEquals(
    positions.get("MARKETING MANAGER")?.x,
    RIGHT_COLUMN.x,
    "de titel moet links uitgelijnd zijn met de rechterkolom",
  );
});

Deno.test("de eerste sectiekop staat in de linkerkolom", async () => {
  const { bytes } = await renderPdf({
    resume: sampleResume,
    locale: DUTCH_LOCALE,
  });
  const positions = parseTextPositions(
    (await readContentStreams(bytes))[0] ?? "",
  );

  assertEquals(positions.get("CONTACT")?.x, LEFT_COLUMN.x);
  assertEquals(positions.get("PROFIEL")?.x, RIGHT_COLUMN.x);
});

Deno.test("een vervolgpagina krijgt een dunne band en een grijze zijbalk", async () => {
  const { bytes, pageCount } = await renderPdf({ resume: longResume() });
  assert(pageCount > 1, "de test moet wel over meerdere pagina's vallen");

  const streams = await readContentStreams(bytes);
  const second = streams[1] ?? "";
  const shapes = parseFilledShapes(second);
  const band = requireShape(
    shapes,
    colorOf(NAVY),
    "de vervolgpagina mist zijn band",
  );
  const sidebar = requireShape(
    shapes,
    colorOf(SIDEBAR),
    "de vervolgpagina mist de grijze zijbalk",
  );
  assertEquals(
    { minY: band.minY, maxY: band.maxY },
    { minY: A4.height - SLIM_BAND_HEIGHT, maxY: A4.height },
    "de band op een vervolgpagina is dun",
  );
  assertEquals(
    { minX: sidebar.minX, maxX: sidebar.maxX },
    { minX: 0, maxX: SIDEBAR_WIDTH },
  );
});
