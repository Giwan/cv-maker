import { systemClock } from "../clock.ts";
import { extractPhoto, loadCvPdf } from "../pdf/data.ts";
import type { Clock } from "../types/clock.ts";
import type { DecodedCvPdf } from "../types/session.ts";

export async function decodeCvPdf(
  bytes: Uint8Array,
  clock: Clock = systemClock,
): Promise<DecodedCvPdf> {
  const { doc, envelope } = await loadCvPdf(bytes);
  const concept = envelope.concept;
  concept.meta.updatedAt = clock.now().toISOString();
  return { concept, photo: extractPhoto(doc) };
}
