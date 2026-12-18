import {
  MAX_PHOTO_DIMENSION,
  MIME_JPEG,
  PHOTO_JPEG_QUALITY,
} from "../../constants/media.ts";
import { blobFromBytes } from "../../binary.ts";
import { installedDocument } from "./browser-document.ts";
import { codedError, codedErrorDetail } from "../../coded-error.ts";
import { UI_ERROR } from "../../constants/errors.ts";
import { isPresent } from "../../guards.ts";
import type {
  ImageBitmapDecoder,
  ImageBitmapDecoderHost,
} from "../../types/application.ts";
import type { PhotoCanvasTarget } from "../../types/ui/photo-transcode.ts";
import type { PhotoInput } from "../../types/pdf.ts";

const CANVAS_TAG = "canvas";
const CONTEXT_2D = "2d";
const FLATTEN_BACKGROUND = "#ffffff";

function installedImageBitmapDecoder(): ImageBitmapDecoder | null {
  const candidate = (globalThis as ImageBitmapDecoderHost).createImageBitmap;
  return isPresent(candidate) ? candidate : null;
}

function scaledDimensions(width: number, height: number): [number, number] {
  const scale = Math.min(1, MAX_PHOTO_DIMENSION / Math.max(width, height));
  return [
    Math.max(1, Math.round(width * scale)),
    Math.max(1, Math.round(height * scale)),
  ];
}

function supportsCanvasContext(canvas: HTMLCanvasElement): boolean {
  return typeof canvas.getContext === "function";
}

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  try {
    return canvas.getContext(CONTEXT_2D);
  } catch {
    return null;
  }
}

function photoCanvas(
  doc: Document,
  width: number,
  height: number,
): PhotoCanvasTarget {
  const canvas = doc.createElement(CANVAS_TAG) as HTMLCanvasElement;
  if (!supportsCanvasContext(canvas)) {
    throw codedError(UI_ERROR.photoCanvasUnavailable);
  }
  canvas.width = width;
  canvas.height = height;
  const context = context2d(canvas);
  if (!isPresent(context)) throw codedError(UI_ERROR.photoCanvasUnavailable);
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
        reject(codedError(UI_ERROR.photoEncodeFailed));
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
  const target = photoCanvas(doc, width, height);
  try {
    flattenPhoto(target.context, bitmap, width, height);
    const blob = await jpegBlob(target.canvas);
    return new Uint8Array(await blob.arrayBuffer());
  } catch (cause) {
    if (isPresent(codedErrorDetail(cause))) throw cause;
    throw codedError(UI_ERROR.photoEncodeFailed);
  }
}

async function decodePhoto(
  input: PhotoInput,
  decode: ImageBitmapDecoder,
): Promise<ImageBitmap | null> {
  try {
    return await decode(blobFromBytes(input.bytes, input.mime));
  } catch {
    return null;
  }
}

export async function transcodePhotoInput(
  input: PhotoInput,
): Promise<PhotoInput> {
  const doc = installedDocument();
  const decode = installedImageBitmapDecoder();
  if (!isPresent(doc)) return input;
  if (!isPresent(decode)) return input;
  const bitmap = await decodePhoto(input, decode);
  if (!isPresent(bitmap)) return input;
  try {
    const [width, height] = scaledDimensions(bitmap.width, bitmap.height);
    const bytes = await encodeJpeg(doc, bitmap, width, height);
    return { bytes, mime: MIME_JPEG };
  } finally {
    bitmap.close();
  }
}
