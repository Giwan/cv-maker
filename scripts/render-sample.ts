import { renderPdf } from "../src/pdf.ts";
import { sampleResume } from "./sample-resume.ts";

const { bytes, pageCount } = await renderPdf({ resume: sampleResume });
await Deno.writeFile("sample.pdf", bytes);
console.log(
  `sample.pdf geschreven (${bytes.length} bytes, ${pageCount} pagina('s))`,
);
