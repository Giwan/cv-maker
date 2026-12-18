import { assert, assertEquals } from "./assert.ts";
import {
  clearConcept,
  diffQuestions,
  exportQuestions,
  importQuestions,
  loadConcept,
  loadQuestions,
  loadState,
  renderSession,
  saveConcept,
  savePhoto,
} from "../src/session.ts";
import { defaultQuestions } from "../src/questions.ts";
import {
  BRITISH_ENGLISH_LOCALE,
  DUTCH_LOCALE,
} from "../src/constants/locale.ts";
import type { ConceptFile } from "../src/types/session.ts";
import { conceptPath, fileNameOf, photoPath } from "../src/paths.ts";
import { ensureDir } from "../src/storage.ts";

const dataDir = await Deno.makeTempDir({ prefix: "cv-maker-data-" });
const exportDirectory = await Deno.makeTempDir({ prefix: "cv-maker-export-" });
Deno.env.set("CV_MAKER_DATA_DIR", dataDir);
Deno.env.set("CV_MAKER_EXPORT_DIR", exportDirectory);
await ensureDir(dataDir);

function concept(answers: Record<string, unknown>): ConceptFile {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    questions: { id: "nl-standaard", version: 1 },
    answers,
    ui: { lastStepId: "contact" },
    meta: { createdAt: now, updatedAt: now, appVersion: "0.2.0" },
  };
}

Deno.test("loadState geeft de standaardset zonder concept", async () => {
  const state = await loadState();
  assertEquals(state.questions.id, "nl-standaard");
  assertEquals(state.concept, null);
});

Deno.test("concept wordt atomaar opgeslagen en gelezen", async () => {
  await saveConcept(concept({ "basics.name": "Ada" }));
  const loaded = await loadConcept();
  assertEquals(loaded?.answers["basics.name"], "Ada");
  const entries = [...Deno.readDirSync(dataDir)].map((entry) => entry.name);
  assert(
    !entries.includes(".concept.json.tmp"),
    "geen tmp-bestand achtergebleven",
  );
});

Deno.test("clearConcept verwijdert concept en foto", async () => {
  const saved = await savePhoto(new Uint8Array([1, 2, 3]), "image/png");
  await saveConcept(concept({ "basics.photo": saved }));
  await clearConcept();
  assertEquals(await loadConcept(), null);
  let exists = true;
  try {
    await Deno.stat(photoPath(saved.file));
  } catch {
    exists = false;
  }
  assert(!exists, "foto hoort verwijderd te zijn");
});

Deno.test("renderSession levert een PDF met paginanummer", async () => {
  const result = await renderSession(
    concept({ "basics.name": "Ada Lovelace" }),
  );
  assert(result.bytes instanceof Uint8Array);
  assert(result.bytes.length > 1000, "PDF lijkt leeg");
  assertEquals(result.pageCount, 1);
  assertEquals(String.fromCharCode(...result.bytes.slice(0, 5)), "%PDF-");
});

Deno.test("een lange cv levert meer dan één pagina", async () => {
  const work = Array.from({ length: 12 }, (_, index) => ({
    position: `Functie ${index + 1}`,
    name: `Werkgever ${index + 1}`,
    period: { van: "2000", tot: "heden" },
    highlights: Array.from(
      { length: 6 },
      (_, line) =>
        `Punt ${
          line + 1
        } met een redelijk lange tekst om te laten zien dat de kolom volloopt.`,
    ),
  }));
  const result = await renderSession(concept({ "basics.name": "Ada", work }));
  assert(
    result.pageCount > 1,
    `verwacht meerdere pagina's, kreeg ${result.pageCount}`,
  );
});

Deno.test("exportQuestions schrijft een envelope", async () => {
  const { path } = await exportQuestions();
  const text = await Deno.readTextFile(path);
  const parsed = JSON.parse(text);
  assertEquals(parsed.kind, "cv-maker-questions");
  assertEquals(parsed.questions.id, "nl-standaard");
  assertEquals(parsed.questions.schemaVersion, 1);
  assert(fileNameOf(path).startsWith("cv-questions - "));
});

Deno.test("exportQuestions uses the active locale in the export filename", async () => {
  const { path } = await exportQuestions(DUTCH_LOCALE);
  assert(fileNameOf(path).startsWith("cv-vragen - "));
});

Deno.test("importQuestions hergebruikt antwoorden op qid", async () => {
  await saveConcept(concept({ "basics.name": "Ada", "basics.phone": "06" }));

  const next = defaultQuestions();
  next.steps[0].questions.push({
    qid: "basics.website",
    type: "text",
    label: "Website",
    map: "basics.url",
  });
  next.steps[0].questions[0].label = "Je volledige naam";

  const summary = await importQuestions(JSON.stringify(next));
  assertEquals(summary.added, ["basics.website"]);
  assertEquals(summary.changed, ["basics.name"]);
  assertEquals(summary.removed, []);

  const stored = await loadConcept();
  assertEquals(stored?.answers["basics.name"], "Ada");
  assertEquals(stored?.answers["basics.website"], undefined);

  const questions = await loadQuestions();
  assertEquals(questions.version, 2);
  assertEquals(questions.steps[0].questions[0].label, "Je volledige naam");
});

Deno.test("importQuestions weigert ongeldige bestanden", async () => {
  let failed = false;
  try {
    await importQuestions(JSON.stringify({ schemaVersion: 1 }));
  } catch {
    failed = true;
  }
  assert(failed, "verwacht een fout bij een ongeldig bestand");
});

Deno.test("diffQuestions vergelijkt op qid", () => {
  const current = defaultQuestions();
  const next = defaultQuestions();
  next.steps[0].questions[0].label = "Anders";
  next.steps[0].questions = next.steps[0].questions.filter((question) =>
    question.qid !== "basics.photo"
  );
  const diff = diffQuestions(current, next);
  assertEquals(diff.changed, ["basics.name"]);
  assertEquals(diff.removed, ["basics.photo"]);
  assertEquals(diff.added, []);
});

Deno.test("diffQuestions ignores localised-text key order", () => {
  const current = defaultQuestions();
  const next = defaultQuestions();
  const label = next.steps[0].questions[0].label;
  if (typeof label === "object") {
    next.steps[0].questions[0].label = Object.fromEntries(
      Object.entries(label).reverse(),
    );
  }

  const diff = diffQuestions(current, next);

  assertEquals(diff.changed, []);
  assertEquals(diff.added, []);
  assertEquals(diff.removed, []);
});

Deno.test("diffQuestions still reports a semantic localised-text change", () => {
  const current = defaultQuestions();
  const next = defaultQuestions();
  const label = next.steps[0].questions[0].label;
  if (typeof label === "object") {
    label[BRITISH_ENGLISH_LOCALE] = "A changed label";
  }

  const diff = diffQuestions(current, next);

  assertEquals(diff.changed, ["basics.name"]);
});

Deno.test("conceptpad staat in de datamap", () => {
  assertEquals(conceptPath(), `${dataDir}/.concept.json`);
});
