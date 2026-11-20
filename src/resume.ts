import type { Question, QuestionSet } from "./questions.ts";
import { photoPath } from "./paths.ts";

export interface Resume {
  basics: Record<string, unknown>;
  work?: Array<Record<string, unknown>>;
  education?: Array<Record<string, unknown>>;
  skills?: Array<Record<string, unknown>>;
  languages?: Array<Record<string, unknown>>;
  certificates?: Array<Record<string, unknown>>;
  meta?: Record<string, unknown>;
}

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

function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "string") return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") {
    return Object.keys(value as object).length === 0;
  }
  return false;
}

function mapQuestion(
  target: Record<string, unknown>,
  question: Question,
  value: unknown,
): void {
  if (question.type === "group") {
    if (!Array.isArray(value)) return;
    const entries = value
      .map((entry) => mapGroupEntry(question, entry))
      .filter((entry) => !isEmpty(entry));
    if (entries.length > 0 && question.map) {
      setPath(target, question.map, entries);
    }
    return;
  }

  if (isEmpty(value)) return;

  if (question.type === "period") {
    // Periodes staan in de standaardset alleen binnen groepen; `target` is dan
    // het groepsobject. JSON Resume wil `startDate`/`endDate` direct op dat
    // object, dus `question.map` (het object `{ van, tot }`) wordt hier niet
    // gebruikt. Een top-level periode heeft in JSON Resume geen plek.
    const period = value as { van?: string; tot?: string };
    if (period.van) setPath(target, "startDate", period.van);
    if (period.tot && period.tot !== "heden") {
      setPath(target, "endDate", period.tot);
    }
    return;
  }

  if (question.type === "rating") {
    // De UI bewaart het label; een oud concept kan nog het niveau als getal
    // bevatten. Beide komen uit op hetzelfde label en hetzelfde niveau.
    const raw = String(value);
    const index = question.options?.indexOf(raw) ?? -1;
    const level = index >= 0 ? index + 1 : Number(raw);
    const label = index >= 0 ? raw : (question.options?.[level - 1] ?? raw);
    if (question.map) setPath(target, question.map, label);
    setPath(target, "custom.level", level);
    return;
  }

  if (question.type === "photo") {
    // Het concept bewaart `{ file, mime }`; een losse bestandsnaam wordt ook
    // geaccepteerd (oudere concepten en de editor).
    const file = typeof value === "string"
      ? value
      : (value as { file?: string })?.file;
    if (!file || !question.map) return;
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
    return;
  }

  if (question.type === "picklist" && Array.isArray(value)) {
    const items = value.map((item) => ({ name: String(item) }));
    if (question.map) setPath(target, question.map, items);
    return;
  }

  if (question.transform === "lines" && typeof value === "string") {
    const lines = value
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    if (question.map) setPath(target, question.map, lines);
    return;
  }

  if (question.map) setPath(target, question.map, value);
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

export function toResume(
  concept: { answers: Record<string, unknown> },
  questions: QuestionSet,
): Resume {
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
