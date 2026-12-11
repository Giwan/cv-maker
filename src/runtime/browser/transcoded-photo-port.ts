import type { PhotoPort, PhotoTranscoder } from "../../types/application.ts";
import { transcodePhotoInput } from "./photo-transcode.ts";

export function createTranscodedPhotoPort(
  port: PhotoPort,
  transcode: PhotoTranscoder = transcodePhotoInput,
): PhotoPort {
  return {
    ...port,
    save: async (input) => await port.save(await transcode(input)),
  };
}
