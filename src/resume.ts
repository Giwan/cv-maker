import { isPresentMarker } from "./answers.ts";
import { QUESTION_TYPE, TRANSFORM } from "./constants/questions.ts";
import {
  RESUME_CUSTOM_LEVEL_PATH,
  RESUME_CUSTOM_PHOTO_PATH,
  RESUME_FIELD,
  RESUME_META_VERSION,
} from "./constants/resume.ts";
import { isGroup, isTransform } from "./question-type.ts";
import {
  hasContent,
  isEmpty,
  isNonEmptyString,
  isRecord,
  isString,
  orEmpty,
} from "./guards.ts";
import { photoFileName } from "./media.ts";
import { portablePhotoReference } from "./photo-reference.ts";
import { contentLines } from "./text-lines.ts";
import type {
  ResolvedQuestion,
  ResolvedQuestionSet,
} from "./types/questions.ts";
import type { ConceptFile } from "./types/session.ts";
import type {
  PhotoReferenceResolver,
  Resume,
  ResumeMapper,
  ResumeVoidMapper,
} from "./types/resume.ts";

function recordAt(
  target: Record<string, unknown>,
  key: string,
): Record<string, unknown> {
  const existing = target[key];
  if (isRecord(existing)) return existing;
  const replacement: Record<string, unknown> = {};
  target[key] = replacement;
  return replacement;
}

function setPath(
  target: Record<string, unknown>,
  path: string,
  value: unknown,
): void {
  const parts = path.split(".");
  let current: Record<string, unknown> = target;
  for (let index = 0; index < parts.length - 1; index++) {
    current = recordAt(current, parts[index]);
  }
  current[parts[parts.length - 1]] = value;
}

function hasConcreteEndDate(value: unknown): boolean {
  return isNonEmptyString(value) && !isPresentMarker(value);
}

const mapPeriod: ResumeMapper = (target, _question, value) => {
  if (!isRecord(value)) return true;
  if (isNonEmptyString(value.van)) {
    setPath(target, RESUME_FIELD.startDate, value.van);
  }
  if (hasConcreteEndDate(value.tot)) {
    setPath(target, RESUME_FIELD.endDate, value.tot);
  }
  return true;
};

function optionLabel(
  question: ResolvedQuestion,
  raw: string,
): string | undefined {
  return question.options?.find((option) => option.value === raw)?.label;
}

const mapOptionLevel: ResumeMapper = (target, question, value) => {
  const raw = String(value);
  const options = orEmpty(question.options);
  const index = options.findIndex((option) => option.value === raw);
  const level = index >= 0 ? index + 1 : Number(raw);
  const label = index >= 0
    ? options[index]?.label ?? raw
    : options[level - 1]?.label ?? raw;
  if (isNonEmptyString(question.map)) setPath(target, question.map, label);
  setPath(target, RESUME_CUSTOM_LEVEL_PATH, level);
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
    parent ? `${parent}.${RESUME_CUSTOM_PHOTO_PATH}` : RESUME_CUSTOM_PHOTO_PATH,
    path,
  );
}

const mapPhoto: ResumeMapper = (
  target,
  question,
  value,
  resolvePhotoReference,
) => {
  const file = photoFileName(value);
  if (!isNonEmptyString(file)) return true;
  if (!isNonEmptyString(question.map)) return true;
  const reference = resolvePhotoReference(file);
  setPath(target, question.map, reference.image);
  setPhotoPath(target, question.map, reference.path);
  return true;
};

const mapPicklist: ResumeMapper = (target, question, value) => {
  if (!Array.isArray(value)) return false;
  const items = value.map((item) => ({
    name: optionLabel(question, String(item)) ?? String(item),
  }));
  if (isNonEmptyString(question.map)) setPath(target, question.map, items);
  return true;
};

const TYPE_MAPPERS: Record<string, ResumeMapper> = {
  [QUESTION_TYPE.period]: mapPeriod,
  [QUESTION_TYPE.rating]: mapOptionLevel,
  [QUESTION_TYPE.select]: mapOptionLevel,
  [QUESTION_TYPE.photo]: mapPhoto,
  [QUESTION_TYPE.picklist]: mapPicklist,
};

function skillEntries(value: string): Array<{ name: string }> {
  return contentLines(value).map((name) => ({ name }));
}

const STRING_TRANSFORM_MAPPERS = {
  [TRANSFORM.lines]: contentLines,
  [TRANSFORM.skills]: skillEntries,
};

function stringTransformValue(
  question: ResolvedQuestion,
  value: unknown,
): unknown {
  const transform = question.transform;
  if (!isString(value)) return value;
  if (!isTransform(transform)) return value;
  return STRING_TRANSFORM_MAPPERS[transform](value);
}

const mapByTransform: ResumeVoidMapper = (target, question, value) => {
  if (!isNonEmptyString(question.map)) return;
  setPath(target, question.map, stringTransformValue(question, value));
};

const mapQuestion: ResumeVoidMapper = (
  target,
  question,
  value,
  resolvePhotoReference,
) => {
  if (isGroup(question.type)) {
    mapGroup(target, question, value, resolvePhotoReference);
    return;
  }
  if (isEmpty(value)) return;
  if (
    TYPE_MAPPERS[question.type]?.(
      target,
      question,
      value,
      resolvePhotoReference,
    )
  ) return;
  mapByTransform(target, question, value, resolvePhotoReference);
};

const mapGroup: ResumeVoidMapper = (
  target,
  question,
  value,
  resolvePhotoReference,
) => {
  if (!Array.isArray(value)) return;
  const entries = value
    .map((entry) => mapGroupEntry(question, entry, resolvePhotoReference))
    .filter((entry) => !isEmpty(entry));
  if (!hasContent(entries)) return;
  if (!isNonEmptyString(question.map)) return;
  setPath(target, question.map, entries);
};

function mapGroupEntry(
  group: ResolvedQuestion,
  entry: unknown,
  resolvePhotoReference: PhotoReferenceResolver,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  if (!isRecord(entry)) return result;
  for (const child of orEmpty(group.questions)) {
    mapQuestion(result, child, entry[child.qid], resolvePhotoReference);
  }
  return result;
}

export function toResume(
  concept: ConceptFile,
  questions: ResolvedQuestionSet,
  resolvePhotoReference: PhotoReferenceResolver = portablePhotoReference,
): Resume {
  const resume: Resume = {
    basics: {},
    meta: {
      version: RESUME_META_VERSION,
      lastModified: new Date().toISOString(),
    },
  };
  for (const step of questions.steps) {
    for (const question of step.questions) {
      mapQuestion(
        resume,
        question,
        concept.answers[question.qid],
        resolvePhotoReference,
      );
    }
  }
  return resume;
}
