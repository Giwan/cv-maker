import { systemClock } from "../clock.ts";
import { SCHEMA_VERSION } from "../constants/schema.ts";
import { isEmpty, orElse } from "../guards.ts";
import type { Clock } from "../types/clock.ts";
import type { QuestionSet } from "../types/questions.ts";
import type { ConceptFile } from "../types/session.ts";
import type { TemplateId } from "../types/template.ts";
import { copyValue, freezeDeep } from "./immutable.ts";

function copyDraft(draft: ConceptFile): ConceptFile {
  return copyValue(draft);
}

function firstStepId(questions: QuestionSet): string {
  return orElse(questions.steps[0]?.id, "");
}

export function createDraft(
  questions: QuestionSet,
  appVersion: string,
  clock: Clock = systemClock,
): ConceptFile {
  const now = clock.now().toISOString();
  return freezeDeep({
    schemaVersion: SCHEMA_VERSION,
    questions: { id: questions.id, version: questions.version },
    answers: {},
    ui: { lastStepId: firstStepId(questions) },
    meta: { createdAt: now, updatedAt: now, appVersion },
  });
}

export function removeAnswer(
  draft: ConceptFile,
  qid: string,
): ConceptFile {
  const next = copyDraft(draft);
  delete next.answers[qid];
  return freezeDeep(next);
}

export function setAnswer(
  draft: ConceptFile,
  qid: string,
  value: unknown,
): ConceptFile {
  if (isEmpty(value)) return removeAnswer(draft, qid);
  const next = copyDraft(draft);
  next.answers[qid] = copyValue(value);
  return freezeDeep(next);
}

export function touchUpdatedAt(
  draft: ConceptFile,
  clock: Clock = systemClock,
): ConceptFile {
  const next = copyDraft(draft);
  next.meta.updatedAt = clock.now().toISOString();
  return freezeDeep(next);
}

export function setLastStepId(
  draft: ConceptFile,
  stepId: string,
): ConceptFile {
  const next = copyDraft(draft);
  next.ui.lastStepId = stepId;
  return freezeDeep(next);
}

export function setPhotoHidden(
  draft: ConceptFile,
  hidden: boolean,
): ConceptFile {
  const next = copyDraft(draft);
  if (hidden) {
    next.ui.photoHidden = true;
  } else {
    delete next.ui.photoHidden;
  }
  return freezeDeep(next);
}

export function setTemplateId(
  draft: ConceptFile,
  templateId: TemplateId,
): ConceptFile {
  const next = copyDraft(draft);
  next.ui.templateId = templateId;
  return freezeDeep(next);
}
