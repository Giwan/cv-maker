import { assertEquals } from "./assert.ts";
import { fixtureConceptWithoutPhoto } from "./char-pdf-fixtures.ts";
import { readContentStreams } from "./pdf-content.ts";
import { parseFilledShapes } from "./pdf-shapes.ts";
import { renderConceptPdf } from "../src/application/render-concept-pdf.ts";
import { resolveQuestionSet } from "../src/application/resolve-questions.ts";
import { TEMPLATE_ID } from "../src/constants/templates.ts";
import { DEFAULT_LOCALE } from "../src/constants/locale.ts";
import { defaultQuestions } from "../src/questions.ts";
import { TEAL_THEME } from "../src/pdf/templates/teal.ts";
import { A4 } from "../src/pdf/theme.ts";

Deno.test("renderConceptPdf gebruikt het sjabloon uit het concept", async () => {
  const base = fixtureConceptWithoutPhoto();
  const concept = { ...base, ui: { ...base.ui, templateId: TEMPLATE_ID.teal } };
  const { bytes } = await renderConceptPdf({
    concept,
    questions: resolveQuestionSet(defaultQuestions(), DEFAULT_LOCALE),
    locale: DEFAULT_LOCALE,
  });
  const shapes = parseFilledShapes((await readContentStreams(bytes))[0] ?? "");
  const lowestBandEdge = Math.min(
    ...shapes.filter((shape) => shape.maxY === A4.height).map((shape) =>
      shape.minY
    ),
  );
  assertEquals(lowestBandEdge, A4.height - TEAL_THEME.bandHeight);
});
