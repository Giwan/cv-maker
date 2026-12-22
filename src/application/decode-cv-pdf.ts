import { systemClock } from "../clock.ts";
import { codedError } from "../coded-error.ts";
import { UI_ERROR } from "../constants/errors.ts";
import { assert } from "../guards.ts";
import { extractPhoto, loadCvPdf } from "../pdf/data.ts";
import { isValidConcept } from "../validate.ts";
import type { Clock } from "../types/clock.ts";
import type { DecodedCvPdf } from "../types/session.ts";

export async function decodeCvPdf(
  bytes: Uint8Array,
  clock: Clock = systemClock,
): Promise<DecodedCvPdf> {
  const { doc, envelope } = await loadCvPdf(bytes);
  const concept = envelope.concept;
  assert(isValidConcept(concept), codedError(UI_ERROR.pdfDamagedData));
  concept.meta.updatedAt = clock.now().toISOString();
  return { concept, photo: extractPhoto(doc) };
}
