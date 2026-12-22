import { codedError } from "../src/coded-error.ts";
import { UI_ERROR } from "../src/constants/errors.ts";
import { assert, isPresent } from "../src/guards.ts";
import { mimeForFile } from "../src/media.ts";
import { renderPdf } from "../src/pdf.ts";
import { sampleResume } from "./sample-resume.ts";

const photoPath = Deno.args[0] ?? "docs/voorbeeld-sjabloon-cv.jpg";
const bytes = await Deno.readFile(photoPath);
const mime = mimeForFile(photoPath);
assert(isPresent(mime), codedError(UI_ERROR.photoMimeNotAllowed));
const { bytes: pdf } = await renderPdf({
  resume: sampleResume,
  photo: { bytes, mime },
});
await Deno.writeFile("sample-photo.pdf", pdf);
console.log(`sample-photo.pdf geschreven (${pdf.length} bytes)`);
