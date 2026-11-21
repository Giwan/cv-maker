/**
 * Ronde foto's op een PDF-pagina.
 *
 * pdf-lib heeft geen `drawImage`-optie voor een ronde uitsnede. Het kan wel via
 * de tekenoperatoren: een cirkelpad als clip zetten, de foto tekenen en de
 * graphics-state weer sluiten. Dat is precies wat dit bestand doet.
 */

import {
  appendBezierCurve,
  clip,
  closePath,
  endPath,
  moveTo,
  type PDFImage,
  type PDFPage,
  popGraphicsState,
  pushGraphicsState,
  rgb,
} from "pdf-lib";
import type { PhotoBox, RoundPhotoOptions } from "../types/pdf.ts";

/** Benadering van een kwartcirkel met één Bezier-segment (standaardwaarde). */
const CIRCLE_KAPPA = 0.5522847498;

const WHITE = rgb(1, 1, 1);

/** Middelpunt van het vierkant waarin de foto staat. */
export function circleCenter(box: PhotoBox): { x: number; y: number } {
  const half = box.size / 2;
  return { x: box.x + half, y: box.y + half };
}

/** Zet een cirkelvormig clip-pad; de caller sluit het met `endCircleClip`. */
export function clipToCircle(page: PDFPage, box: PhotoBox): void {
  const radius = box.size / 2;
  const { x, y } = circleCenter(box);
  const k = CIRCLE_KAPPA * radius;
  page.pushOperators(
    pushGraphicsState(),
    moveTo(x + radius, y),
    appendBezierCurve(x + radius, y + k, x + k, y + radius, x, y + radius),
    appendBezierCurve(x - k, y + radius, x - radius, y + k, x - radius, y),
    appendBezierCurve(x - radius, y - k, x - k, y - radius, x, y - radius),
    appendBezierCurve(x + k, y - radius, x + radius, y - k, x + radius, y),
    closePath(),
    clip(),
    endPath(),
  );
}

/** Heft het clip-pad van `clipToCircle` op. */
export function endCircleClip(page: PDFPage): void {
  page.pushOperators(popGraphicsState());
}

/** Tekent de lichte ring achter de foto, zodat een donkere foto niet wegvalt. */
function drawRing(
  page: PDFPage,
  box: PhotoBox,
  options: RoundPhotoOptions,
): void {
  const ringWidth = options.ringWidth ?? 0;
  if (ringWidth <= 0) return;
  const { x, y } = circleCenter(box);
  page.drawCircle({
    x,
    y,
    size: box.size / 2 + ringWidth,
    color: options.ringColor ?? WHITE,
  });
}

/**
 * Tekent een foto cirkelvormig uitgesneden, optioneel met een lichte ring
 * eromheen. Zonder foto doet de functie niets.
 */
export function drawRoundPhoto(
  page: PDFPage,
  image: PDFImage,
  box: PhotoBox,
  options: RoundPhotoOptions = {},
): void {
  drawRing(page, box, options);
  clipToCircle(page, box);
  page.drawImage(image, {
    x: box.x,
    y: box.y,
    width: box.size,
    height: box.size,
  });
  endCircleClip(page);
}
