import { PRESENT } from "./constants/answers.ts";
import { QUESTION_TYPE, TRANSFORM } from "./constants/questions.ts";
import { isGroup } from "./question-type.ts";
import { hasContent, isEmpty, isNonNullObject } from "./guards.ts";
import { photoFileName } from "./media.ts";
import { photoPath } from "./paths.ts";
import { isWindows } from "./platform.ts";
import type { Concept, Question, QuestionSet } from "./types/questions.ts";
import type { Resume } from "./types/resume.ts";

type Mapper = (
  target: Record<string, unknown>,
  question: Question,
  value: unknown,
) => boolean;

type VoidMapper = (
  target: Record<string, unknown>,
  question: Question,
  value: unknown,
) => void;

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
    if (!isNonNullObject(next) || Array.isArray(next)) {
      current[key] = {};
    }
    current = current[key] as Record<string, unknown>;
  }
  current[parts[parts.length - 1]] = value;
}

function fileUri(path: string): string {
  if (isWindows()) {
    return `file:///${path.replace(/\\/g, "/")}`;
  }
  return `file://${path}`;
}

function isPresentMarker(value: unknown): boolean {
  return value === PRESENT;
}

function splitLines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(hasContent);
}

const mapPeriod: Mapper = (target, _question, value) => {
  const period = value as { van?: string; tot?: string };
  if (period.van) setPath(target, "startDate", period.van);
  if (period.tot && !isPresentMarker(period.tot)) {
    setPath(target, "endDate", period.tot);
  }
  return true;
};

const mapRating: Mapper = (target, question, value) => {
  const raw = String(value);
  const index = question.options?.indexOf(raw) ?? -1;
  const level = index >= 0 ? index + 1 : Number(raw);
  const label = index >= 0 ? raw : (question.options?.[level - 1] ?? raw);
  if (question.map) setPath(target, question.map, label);
  setPath(target, "custom.level", level);
  return true;
};

function setPhotoPath(
  target: Record<string, unknown>,
  map: string,
  path: string,
): void {
  const parent = map.includes(".") ? map.slice(0, map.lastIndexOf(".")) : "";
  setPath(
    target,
    parent ? `${parent}.custom.photoPath` : "custom.photoPath",
    path,
  );
}

const mapPhoto: Mapper = (target, question, value) => {
  const file = photoFileName(value);
  if (!file || !question.map) return true;
  const path = photoPath(file);
  setPath(target, question.map, fileUri(path));
  setPhotoPath(target, question.map, path);
  return true;
};

const mapPicklist: Mapper = (target, question, value) => {
  if (!Array.isArray(value)) return false;
  const items = value.map((item) => ({ name: String(item) }));
  if (question.map) setPath(target, question.map, items);
  return true;
};

const TYPE_MAPPERS: Record<string, Mapper> = {
  [QUESTION_TYPE.period]: mapPeriod,
  [QUESTION_TYPE.rating]: mapRating,
  [QUESTION_TYPE.photo]: mapPhoto,
  [QUESTION_TYPE.picklist]: mapPicklist,
};

const isLinesTransform = (transform: unknown): boolean =>
  transform === TRANSFORM.lines;

const isSkillsTransform = (transform: unknown): boolean =>
  transform === TRANSFORM.skills;

const mapByTransform: VoidMapper = (target, question, value) => {
  if (!question.map) return;
  if (isLinesTransform(question.transform) && typeof value === "string") {
    setPath(target, question.map, splitLines(value));
    return;
  }
  if (isSkillsTransform(question.transform) && typeof value === "string") {
    setPath(
      target,
      question.map,
      splitLines(value).map((name) => ({ name })),
    );
    return;
  }
  setPath(target, question.map, value);
};

const mapQuestion: VoidMapper = (target, question, value) => {
  if (isGroup(question.type)) {
    mapGroup(target, question, value);
    return;
  }
  if (isEmpty(value)) return;
  if (TYPE_MAPPERS[question.type]?.(target, question, value)) return;
  mapByTransform(target, question, value);
};

const mapGroup: VoidMapper = (target, question, value) => {
  if (!Array.isArray(value)) return;
  const entries = value
    .map((entry) => mapGroupEntry(question, entry))
    .filter((entry) => !isEmpty(entry));
  if (hasContent(entries) && question.map) {
    setPath(target, question.map, entries);
  }
};

function mapGroupEntry(
  group: Question,
  entry: unknown,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  if (!isNonNullObject(entry)) return result;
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
