import { assert, assertEquals } from "./assert.ts";
import { readContentStreams } from "./pdf-content.ts";
import { parseFilledShapes, parseTextPositions } from "./pdf-shapes.ts";
import { sampleResume } from "../scripts/sample-resume.ts";
import { renderPdf } from "../src/pdf.ts";
import {
  DEFAULT_TEMPLATE_ID,
  TEMPLATE_ID,
  TEMPLATE_IDS,
} from "../src/constants/templates.ts";
import {
  contentTop,
  headerText,
  mainColumn,
  photoBox,
  SIDEBAR_WIDTH,
  sidebarColumn,
  sidebarRect,
} from "../src/pdf/layout.ts";
import { A4 } from "../src/pdf/theme.ts";
import { CLASSIC_THEME } from "../src/pdf/templates/classic.ts";
import { CLASSIC_RIGHT_THEME } from "../src/pdf/templates/classic-right.ts";
import { TEAL_THEME } from "../src/pdf/templates/teal.ts";
import { templateFor } from "../src/pdf/templates/registry.ts";
import type { RGB } from "pdf-lib";
import type { TemplateId } from "../src/types/template.ts";

function colorOf(color: RGB): number[] {
  return [color.red, color.green, color.blue].map((value) =>
    Number(value.toFixed(3))
  );
}

async function firstPageShapes(templateId?: TemplateId) {
  const { bytes } = await renderPdf({ resume: sampleResume, templateId });
  return parseFilledShapes((await readContentStreams(bytes))[0] ?? "");
}

function shapeIn(shapes: ReturnType<typeof parseFilledShapes>, color: RGB) {
  const [red, green, blue] = colorOf(color);
  return shapes.find((shape) =>
    shape.color[0] === red && shape.color[1] === green &&
    shape.color[2] === blue
  );
}

Deno.test("er zijn precies drie sjablonen en klassiek is de standaard", () => {
  assertEquals([...TEMPLATE_IDS], ["classic", "classic-right", "teal"]);
  assertEquals(DEFAULT_TEMPLATE_ID, TEMPLATE_ID.classic);
});

Deno.test("de klassieke opmaak houdt de huidige maten", () => {
  assertEquals(sidebarColumn(CLASSIC_THEME), { x: 20, width: 144 });
  assertEquals(mainColumn(CLASSIC_THEME), {
    x: 204,
    width: A4.width - 184 - 20 - 40,
  });
  assertEquals(contentTop(CLASSIC_THEME), A4.height - 118 - 38);
  assertEquals(headerText(CLASSIC_THEME), {
    x: 204,
    nameY: A4.height - 56,
    titleY: A4.height - 80,
  });
  assertEquals(photoBox(CLASSIC_THEME), {
    x: 50,
    y: A4.height - 118 + 17,
    size: 84,
  });
});

Deno.test("een zijbalk rechts spiegelt zijbalk, foto en kolommen", () => {
  const sidebarX = A4.width - SIDEBAR_WIDTH;
  assertEquals(sidebarRect(CLASSIC_RIGHT_THEME, 118).x, sidebarX);
  assertEquals(sidebarColumn(CLASSIC_RIGHT_THEME).x, sidebarX + 20);
  assertEquals(mainColumn(CLASSIC_RIGHT_THEME).x, 40);
  assertEquals(headerText(CLASSIC_RIGHT_THEME).x, 40);
  assertEquals(photoBox(CLASSIC_RIGHT_THEME).x, sidebarX + 50);
});

Deno.test("een smalle band verschuift de inhoud en de koptekst", () => {
  const band = TEAL_THEME.bandHeight;
  assert(band < CLASSIC_THEME.bandHeight, "teal heeft een smallere band");
  assertEquals(contentTop(TEAL_THEME), A4.height - band - 38);
  assert(
    headerText(TEAL_THEME).titleY > A4.height - band,
    "de titel blijft binnen de band",
  );
});

Deno.test("templateFor valt terug op klassiek", () => {
  assertEquals(templateFor(TEMPLATE_ID.teal).id, TEMPLATE_ID.teal);
  assertEquals(templateFor(undefined).id, TEMPLATE_ID.classic);
  assertEquals(templateFor("onbekend").id, TEMPLATE_ID.classic);
});

Deno.test("renderPdf zonder sjabloon gelijk aan klassiek", async () => {
  assertEquals(
    await firstPageShapes(),
    await firstPageShapes(TEMPLATE_ID.classic),
  );
});

Deno.test("classic-right tekent de zijbalk aan de rechterrand", async () => {
  const sidebar = shapeIn(
    await firstPageShapes(TEMPLATE_ID.classicRight),
    CLASSIC_RIGHT_THEME.palette.sidebar,
  );
  assertEquals(
    { minX: sidebar?.minX, maxX: sidebar?.maxX },
    { minX: A4.width - SIDEBAR_WIDTH, maxX: A4.width },
  );
});

Deno.test("teal tekent een smalle band in petrol", async () => {
  const band = shapeIn(
    await firstPageShapes(TEMPLATE_ID.teal),
    TEAL_THEME.palette.band,
  );
  assertEquals(
    { minY: band?.minY, maxY: band?.maxY },
    { minY: A4.height - TEAL_THEME.bandHeight, maxY: A4.height },
  );
});

Deno.test("classic-right zet de naam op de hoofdkolom links", async () => {
  const { bytes } = await renderPdf({
    resume: sampleResume,
    templateId: TEMPLATE_ID.classicRight,
  });
  const positions = parseTextPositions(
    (await readContentStreams(bytes))[0] ?? "",
  );
  assertEquals(positions.get("RICHARD SANCHEZ")?.x, 40);
});
