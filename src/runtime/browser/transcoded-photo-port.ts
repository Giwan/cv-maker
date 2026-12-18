import { codedErrorDetail } from "../../coded-error.ts";
import { PHOTO_TRANSCODE_FALLBACK_ERRORS } from "../../constants/errors.ts";
import { isPresent } from "../../guards.ts";
import type { PhotoPort, PhotoTranscoder } from "../../types/application.ts";
import type { PhotoInput } from "../../types/pdf.ts";
import { transcodePhotoInput } from "./photo-transcode.ts";

function isTranscodeFallback(cause: unknown): boolean {
  const code = codedErrorDetail(cause)?.code;
  return isPresent(code) && PHOTO_TRANSCODE_FALLBACK_ERRORS.includes(code);
}

async function photoForSave(
  input: PhotoInput,
  transcode: PhotoTranscoder,
): Promise<PhotoInput> {
  try {
    return await transcode(input);
  } catch (cause) {
    if (isTranscodeFallback(cause)) return input;
    throw cause;
  }
}

export function createTranscodedPhotoPort(
  port: PhotoPort,
  transcode: PhotoTranscoder = transcodePhotoInput,
): PhotoPort {
  return {
    ...port,
    save: async (input) =>
      await port.save(await photoForSave(input, transcode)),
  };
}
