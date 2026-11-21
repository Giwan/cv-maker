/**
 * Rendert het voorbeeld-CV met een foto, zodat de fotoplaatsing visueel te
 * controleren is. Schrijft `sample-photo.pdf`.
 */

import { renderPdf } from "../src/pdf.ts";
import { sampleResume } from "./sample-resume.ts";

const photoPath = Deno.args[0] ?? "docs/voorbeeld-sjabloon-cv.jpg";
const bytes = await Deno.readFile(photoPath);
const mime = photoPath.endsWith(".png") ? "image/png" : "image/jpeg";
const { bytes: pdf } = await renderPdf(sampleResume, { bytes, mime });
await Deno.writeFile("sample-photo.pdf", pdf);
console.log(`sample-photo.pdf geschreven (${pdf.length} bytes)`);
