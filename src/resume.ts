import { isEmpty } from "./guards.ts";
import { photoPath } from "./paths.ts";
import type { Concept, Question, QuestionSet } from "./types/questions.ts";
import type { Resume } from "./types/resume.ts";

// ---------------------------------------------------------------------------
// Paden en kleine helpers
// ---------------------------------------------------------------------------

function setPath(
  target: Record<string, unknown>,
  path: string,
  value: unknown,
): void {
  const parts = path.split(".");
  let current: Record<string, unknown> = target;
  for (let index = 0; index < parts.length - 1; index++) {
    const key = parts[index];
    const next = current[key];
    if (typeof next !== "object" || next === null || Array.isArray(next)) {
      current[key] = {};
    }
    current = current[key] as Record<string, unknown>;
  }
  current[parts[parts.length - 1]] = value;
}

function fileUri(path: string): string {
  if (Deno.build.os === "windows") {
    return `file:///${path.replace(/\\/g, "/")}`;
  }
  return `file://${path}`;
}

/** Splitst een tekstveld in losse, niet-lege regels. */
function splitLines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

// ---------------------------------------------------------------------------
// Antwoorden naar JSON Resume
// ---------------------------------------------------------------------------

function mapPeriod(
  target: Record<string, unknown>,
  _question: Question,
  value: unknown,
): boolean {
  // Periodes staan in de standaardset alleen binnen groepen; `target` is dan
  // het groepsobject. JSON Resume wil `startDate`/`endDate` direct op dat
  // object, dus `question.map` (het object `{ van, tot }`) wordt hier niet
  // gebruikt. Een top-level periode heeft in JSON Resume geen plek.
  const period = value as { van?: string; tot?: string };
  if (period.van) setPath(target, "startDate", period.van);
  if (period.tot && period.tot !== "heden") {
    setPath(target, "endDate", period.tot);
  }
  return true;
}

function mapRating(
  target: Record<string, unknown>,
  question: Question,
  value: unknown,
): boolean {
  // De UI bewaart het label; een oud concept kan nog het niveau als getal
  // bevatten. Beide komen uit op hetzelfde label en hetzelfde niveau.
  const raw = String(value);
  const index = question.options?.indexOf(raw) ?? -1;
  const level = index >= 0 ? index + 1 : Number(raw);
  const label = index >= 0 ? raw : (question.options?.[level - 1] ?? raw);
  if (question.map) setPath(target, question.map, label);
  setPath(target, "custom.level", level);
  return true;
}

function mapPhoto(
  target: Record<string, unknown>,
  question: Question,
  value: unknown,
): boolean {
  // Het concept bewaart `{ file, mime }`; een losse bestandsnaam wordt ook
  // geaccepteerd (oudere concepten en de editor).
  const file = typeof value === "string"
    ? value
    : (value as { file?: string })?.file;
  if (!file || !question.map) return true;
  const path = photoPath(file);
  setPath(target, question.map, fileUri(path));
  // Het pad zelf blijft beschikbaar voor de PDF en voor later opruimen.
  const parent = question.map.includes(".")
    ? question.map.slice(0, question.map.lastIndexOf("."))
    : "";
  setPath(
    target,
    parent ? `${parent}.custom.photoPath` : "custom.photoPath",
    path,
  );
  return true;
}

/** Geeft `false` als dit vraagtype de waarde niet zelf afhandelt. */
function mapPicklist(
  target: Record<string, unknown>,
  question: Question,
  value: unknown,
): boolean {
  if (!Array.isArray(value)) return false;
  const items = value.map((item) => ({ name: String(item) }));
  if (question.map) setPath(target, question.map, items);
  return true;
}

/** Type-specifieke mappers; de rest gaat via `mapByTransform`. */
const TYPE_MAPPERS: Record<
  string,
  (
    target: Record<string, unknown>,
    question: Question,
    value: unknown,
  ) => boolean
> = {
  period: mapPeriod,
  rating: mapRating,
  photo: mapPhoto,
  picklist: mapPicklist,
};

function mapByTransform(
  target: Record<string, unknown>,
  question: Question,
  value: unknown,
): void {
  if (!question.map) return;
  if (question.transform === "lines" && typeof value === "string") {
    setPath(target, question.map, splitLines(value));
    return;
  }
  if (question.transform === "skills" && typeof value === "string") {
    setPath(
      target,
      question.map,
      splitLines(value).map((name) => ({ name })),
    );
    return;
  }
  setPath(target, question.map, value);
}

function mapQuestion(
  target: Record<string, unknown>,
  question: Question,
  value: unknown,
): void {
  if (question.type === "group") {
    mapGroup(target, question, value);
    return;
  }
  if (isEmpty(value)) return;
  if (TYPE_MAPPERS[question.type]?.(target, question, value)) return;
  mapByTransform(target, question, value);
}

function mapGroup(
  target: Record<string, unknown>,
  question: Question,
  value: unknown,
): void {
  if (!Array.isArray(value)) return;
  const entries = value
    .map((entry) => mapGroupEntry(question, entry))
    .filter((entry) => !isEmpty(entry));
  if (entries.length > 0 && question.map) {
    setPath(target, question.map, entries);
  }
}

function mapGroupEntry(
  group: Question,
  entry: unknown,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  if (typeof entry !== "object" || entry === null) return result;
  const record = entry as Record<string, unknown>;
  for (const child of group.questions ?? []) {
    mapQuestion(result, child, record[child.qid]);
  }
  return result;
}

export function toResume(concept: Concept, questions: QuestionSet): Resume {
  const resume: Resume = {
    basics: {},
    meta: {
      version: "v1.0.0",
      lastModified: new Date().toISOString(),
    },
  };
  for (const step of questions.steps) {
    for (const question of step.questions) {
      mapQuestion(
        resume as unknown as Record<string, unknown>,
        question,
        concept.answers[question.qid],
      );
    }
  }
  return resume;
}
