import {
  isAllowedPhotoMime,
  isWithinPhotoSize,
} from "../../application/photo-validation.ts";
import { codedError } from "../../coded-error.ts";
import { systemClock } from "../../clock.ts";
import { UI_ERROR } from "../../constants/errors.ts";
import { assert } from "../../guards.ts";
import { extensionForMime } from "../../media.ts";
import type { BrowserPhotoPort } from "../../types/application.ts";
import type { Clock } from "../../types/clock.ts";
import type { PhotoInput } from "../../types/pdf.ts";

function copyBytes(bytes: Uint8Array): Uint8Array {
  return new Uint8Array(bytes);
}

function memoryPhotoFileName(
  mime: string,
  moment: Date,
  sequence: number,
): string {
  return `foto-${moment.getTime()}-${sequence}.${extensionForMime(mime)}`;
}

function validatePhoto(input: PhotoInput): void {
  assert(
    isAllowedPhotoMime(input.mime),
    codedError(UI_ERROR.photoMimeNotAllowed),
  );
  assert(
    isWithinPhotoSize(input.bytes.byteLength),
    codedError(UI_ERROR.photoTooLarge),
  );
}

export function createMemoryPhotoPort(
  clock: Clock = systemClock,
): BrowserPhotoPort {
  const photos = new Map<string, PhotoInput>();
  let sequence = 0;

  return {
    save: (input) => {
      validatePhoto(input);
      sequence += 1;
      const file = memoryPhotoFileName(input.mime, clock.now(), sequence);
      photos.set(file, { bytes: copyBytes(input.bytes), mime: input.mime });
      return Promise.resolve({ file, mime: input.mime });
    },
    remove: (file) => {
      photos.delete(file);
      return Promise.resolve();
    },
    read: (file) => {
      const photo = photos.get(file);
      return Promise.resolve(photo ? copyBytes(photo.bytes) : null);
    },
    seed: (file, input) => {
      photos.set(file, { bytes: copyBytes(input.bytes), mime: input.mime });
    },
    clear: () => {
      photos.clear();
    },
  };
}
