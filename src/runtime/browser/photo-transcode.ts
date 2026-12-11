import {
  MAX_PHOTO_DIMENSION,
  MIME_JPEG,
  PHOTO_JPEG_QUALITY,
} from "../../constants/media.ts";
import { isPresent } from "../../guards.ts";
import type { PhotoInput } from "../../types/pdf.ts";

const CANVAS_TAG = "canvas";
const CONTEXT_2D = "2d";
const FLATTEN_BACKGROUND = "#ffffff";

function installedDocument(): Document | null {
  const candidate = (globalThis as { document?: Document }).document;
  return isPresent(candidate?.createElement) ? candidate : null;
}

function installedImageBitmapDecoder():
  | ((
    blob: Blob,
  ) => Promise<ImageBitmap>)
  | null {
  const candidate = (globalThis as {
    createImageBitmap?: (blob: Blob) => Promise<ImageBitmap>;
  }).createImageBitmap;
  return isPresent(candidate) ? candidate : null;
}

function scaledDimensions(width: number, height: number): [number, number] {
  const scale = Math.min(1, MAX_PHOTO_DIMENSION / Math.max(width, height));
  return [
    Math.max(1, Math.round(width * scale)),
    Math.max(1, Math.round(height * scale)),
  ];
}

function photoCanvas(
  doc: Document,
  width: number,
  height: number,
): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } {
  const canvas = doc.createElement(CANVAS_TAG) as HTMLCanvasElement;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext(CONTEXT_2D);
  if (!isPresent(context)) throw new Error("Canvas 2D context unavailable");
  return { canvas, context };
}

function flattenPhoto(
  context: CanvasRenderingContext2D,
  bitmap: ImageBitmap,
  width: number,
  height: number,
): void {
  context.fillStyle = FLATTEN_BACKGROUND;
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
}

function jpegBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (isPresent(blob)) {
          resolve(blob);
          return;
        }
        reject(new Error("JPEG encoding failed"));
      },
      MIME_JPEG,
      PHOTO_JPEG_QUALITY,
    );
  });
}

async function encodeJpeg(
  doc: Document,
  bitmap: ImageBitmap,
  width: number,
  height: number,
): Promise<Uint8Array> {
  const { canvas, context } = photoCanvas(doc, width, height);
  flattenPhoto(context, bitmap, width, height);
  const blob = await jpegBlob(canvas);
  return new Uint8Array(await blob.arrayBuffer());
}

export async function transcodePhotoInput(
  input: PhotoInput,
): Promise<PhotoInput> {
  try {
    const doc = installedDocument();
    const decode = installedImageBitmapDecoder();
    if (!isPresent(doc) || !isPresent(decode)) return input;
    const bitmap = await decode(
      new Blob([input.bytes as unknown as BlobPart]),
    );
    try {
      const [width, height] = scaledDimensions(bitmap.width, bitmap.height);
      const bytes = await encodeJpeg(doc, bitmap, width, height);
      return { bytes, mime: MIME_JPEG };
    } finally {
      bitmap.close();
    }
  } catch {
    return input;
  }
}
