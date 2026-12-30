import { assert } from "./assert.ts";
import { readContentStreams } from "./pdf-content.ts";
import { parseTextPositions } from "./pdf-shapes.ts";
import { renderPdf } from "../src/pdf.ts";
import { ANSWER_NO, ANSWER_YES } from "../src/constants/answers.ts";
import { DUTCH_LOCALE } from "../src/constants/locale.ts";
import { sampleResume } from "../scripts/sample-resume.ts";
import type { Resume } from "../src/types/resume.ts";

async function renderedText(resume: Resume): Promise<string[]> {
  const { bytes } = await renderPdf({ resume, locale: DUTCH_LOCALE });
  const streams = await readContentStreams(bytes);
  const texts: string[] = [];
  for (const stream of streams) {
    for (const text of parseTextPositions(stream).keys()) {
      texts.push(text);
    }
  }
  return texts;
}

Deno.test("renderPdf: draws the education score when present", async () => {
  const resume: Resume = {
    ...sampleResume,
    education: [
      {
        institution: "Wardenia University",
        studyType: "Master of Business Management",
        endDate: "2021",
        score: "8.5",
        custom: { diploma: ANSWER_YES },
      },
    ],
  };

  const texts = await renderedText(resume);
  assert(
    texts.includes("Cijfer: 8.5"),
    `the score must be drawn, got: ${texts.join(" | ")}`,
  );
});

Deno.test("renderPdf: draws the no-diploma notice for a no answer", async () => {
  const resume: Resume = {
    ...sampleResume,
    education: [
      {
        institution: "Wardenia University",
        studyType: "Master of Business Management",
        endDate: "2021",
        custom: { diploma: ANSWER_NO },
      },
    ],
  };

  const texts = await renderedText(resume);
  assert(
    texts.includes("Geen diploma"),
    `the no-diploma notice must be drawn, got: ${texts.join(" | ")}`,
  );
});

Deno.test("renderPdf: skips the education area when it is empty", async () => {
  const resume: Resume = {
    ...sampleResume,
    education: [
      {
        institution: "Wardenia University",
        endDate: "2021",
        custom: { diploma: ANSWER_YES },
      },
    ],
  };

  const texts = await renderedText(resume);
  assert(
    texts.includes("Wardenia University"),
    "the institution must still be drawn without a study area",
  );
});
