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

const CIRCLE_KAPPA = 0.5522847498;

const WHITE = rgb(1, 1, 1);

export function circleCenter(box: PhotoBox): { x: number; y: number } {
  const half = box.size / 2;
  return { x: box.x + half, y: box.y + half };
}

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

export function endCircleClip(page: PDFPage): void {
  page.pushOperators(popGraphicsState());
}

function hasRing(options: RoundPhotoOptions): boolean {
  return (options.ringWidth ?? 0) > 0;
}

function drawRing(
  page: PDFPage,
  box: PhotoBox,
  options: RoundPhotoOptions,
): void {
  if (!hasRing(options)) return;
  const { x, y } = circleCenter(box);
  page.drawCircle({
    x,
    y,
    size: box.size / 2 + (options.ringWidth ?? 0),
    color: options.ringColor ?? WHITE,
  });
}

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
