import { PDFDocument } from "pdf-lib";
import { assert, assertEquals } from "./assert.ts";
import { readContentStreams } from "./pdf-content.ts";
import {
  circleCenter,
  clipToCircle,
  drawRoundPhoto,
} from "../src/pdf/photo.ts";
import { renderPdf } from "../src/pdf.ts";
import { sampleResume } from "../scripts/sample-resume.ts";

/** 1×1 transparante PNG; genoeg om een echte afbeelding in te sluiten. */
const TINY_PNG = Uint8Array.from(
  atob(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  ),
  (character) => character.charCodeAt(0),
);

const BOX = { x: 40, y: 700, size: 84 };

/** Maakt een lege pagina met een ingesloten afbeelding. */
async function pageWithImage() {
  const doc = await PDFDocument.create();
  const page = doc.addPage([300, 300]);
  const image = await doc.embedPng(TINY_PNG);
  return { doc, page, image };
}

/** Regels van een content-stream zonder lege regels. */
function operatorsOf(stream: string): string[] {
  return stream.split("\n").map((line) => line.trim()).filter(Boolean);
}

/** Het tekencommando van een regel (`m`, `c`, `Do`, …). */
function operatorOf(line: string): string {
  return line.split(" ").pop() ?? "";
}

/** Hoe vaak een tekencommando in de stream voorkomt. */
function countOperator(lines: string[], operator: string): number {
  return lines.filter((line) => operatorOf(line) === operator).length;
}

Deno.test("circleCenter geeft het midden van het fotovierkant", () => {
  assertEquals(circleCenter(BOX), { x: 82, y: 742 });
});

Deno.test("clipToCircle zet een gesloten cirkelpad met vier bogen", async () => {
  const { doc, page } = await pageWithImage();
  clipToCircle(page, BOX);
  const [stream] = await readContentStreams(await doc.save());
  const operators = operatorsOf(stream);

  assertEquals(countOperator(operators, "c"), 4);
  assertEquals(countOperator(operators, "h"), 1);
  assertEquals(countOperator(operators, "W"), 1);
  assertEquals(countOperator(operators, "n"), 1);

  // Het pad begint rechts van het midden en komt daar ook weer uit.
  const radius = BOX.size / 2;
  assert(
    operators.includes(`${BOX.x + BOX.size} ${BOX.y + radius} m`),
    "het pad moet rechts van het midden beginnen",
  );
});

Deno.test("drawRoundPhoto klipt de afbeelding en sluit de state weer", async () => {
  const { doc, page, image } = await pageWithImage();
  drawRoundPhoto(page, image, BOX);
  const [stream] = await readContentStreams(await doc.save());
  const operators = operatorsOf(stream);

  // q … W n … Do … Q: clippen, tekenen, opruimen.
  assertEquals(operatorOf(operators[0]), "q");
  assertEquals(operatorOf(operators[operators.length - 1]), "Q");
  assert(
    countOperator(operators, "W") === 1,
    "de uitsnede moet als clip staan",
  );
  assert(countOperator(operators, "Do") === 1, "de foto moet getekend worden");
});

Deno.test("drawRoundPhoto tekent de ring alleen als daar om gevraagd is", async () => {
  const withoutRing = await pageWithImage();
  drawRoundPhoto(withoutRing.page, withoutRing.image, BOX);
  const plain = operatorsOf(
    (await readContentStreams(await withoutRing.doc.save()))[0],
  );

  const withRing = await pageWithImage();
  drawRoundPhoto(withRing.page, withRing.image, BOX, { ringWidth: 3 });
  const ringed = operatorsOf(
    (await readContentStreams(await withRing.doc.save()))[0],
  );

  assert(
    ringed.length > plain.length,
    "de ring moet extra tekenwerk opleveren",
  );
});

Deno.test("renderPdf zet de foto in de band rond uitgesneden", async () => {
  const result = await renderPdf(sampleResume, {
    bytes: TINY_PNG,
    mime: "image/png",
  });
  const streams = await readContentStreams(result.bytes);
  const clipt = streams.filter((stream) =>
    countOperator(operatorsOf(stream), "W") > 0
  );

  assertEquals(clipt.length, 1, "precies één uitsnede in de PDF");
  assert(
    countOperator(operatorsOf(clipt[0]), "Do") === 1,
    "de foto moet binnen de uitsnede staan",
  );
});
