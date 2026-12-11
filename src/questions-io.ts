import { QUESTION_EXPORT_KIND } from "./constants/questions.ts";
import { SCHEMA_VERSION } from "./constants/schema.ts";
import { isGroup } from "./question-type.ts";
import { assert, isEmpty } from "./guards.ts";
import { timestamp } from "./naming.ts";
import { exportDir } from "./paths.ts";
import { uniquePath } from "./storage.ts";
import { loadQuestions, saveQuestions } from "./store/questions.ts";
import type { Question, QuestionSet } from "./types/questions.ts";
import type { ImportSummary, QuestionExport } from "./types/session.ts";
import { firstValidationMessage, validateQuestionSet } from "./validate.ts";
import { APP_NAME, APP_VERSION } from "./version.ts";

export async function exportQuestions(): Promise<{ path: string }> {
  const questions = await loadQuestions();
  const envelope: QuestionExport = {
    kind: QUESTION_EXPORT_KIND,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    source: { app: APP_NAME, appVersion: APP_VERSION },
    questions,
  };
  const path = await uniquePath(
    exportDir(),
    `cv-vragen - ${timestamp()}`,
    "json",
  );
  await Deno.writeTextFile(path, JSON.stringify(envelope, null, 2));
  return { path };
}

function collectQuestionIds(set: QuestionSet): Map<string, Question> {
  const result = new Map<string, Question>();
  const walk = (questions: Question[], prefix: string): void => {
    for (const question of questions) {
      const key = prefix ? `${prefix}/${question.qid}` : question.qid;
      result.set(key, question);
      if (isGroup(question.type) && question.questions) {
        walk(question.questions, key);
      }
    }
  };
  for (const step of set.steps) walk(step.questions, "");
  return result;
}

export function diffQuestions(
  current: QuestionSet,
  next: QuestionSet,
): { added: string[]; removed: string[]; changed: string[] } {
  const before = collectQuestionIds(current);
  const after = collectQuestionIds(next);
  const added: string[] = [];
  const removed: string[] = [];
  const changed: string[] = [];
  for (const [qid, question] of after) {
    const previous = before.get(qid);
    if (!previous) {
      added.push(qid);
    } else if (JSON.stringify(previous) !== JSON.stringify(question)) {
      changed.push(qid);
    }
  }
  for (const qid of before.keys()) {
    if (!after.has(qid)) removed.push(qid);
  }
  return { added, removed, changed };
}

function parseImportPayload(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    throw new Error("Dit bestand is geen geldige vragenlijst.");
  }
}

function unwrapQuestionSet(parsed: unknown): unknown {
  const envelope = parsed as { kind?: string; questions?: unknown };
  return envelope?.kind === QUESTION_EXPORT_KIND ? envelope.questions : parsed;
}

function asValidQuestionSet(candidate: unknown): QuestionSet {
  const errors = validateQuestionSet(candidate);
  assert(
    isEmpty(errors),
    `Deze vragenlijst klopt niet: ${firstValidationMessage(errors)}`,
  );
  return candidate as QuestionSet;
}

export async function importQuestions(json: string): Promise<ImportSummary> {
  const next = asValidQuestionSet(unwrapQuestionSet(parseImportPayload(json)));
  const current = await loadQuestions();
  const diff = diffQuestions(current, next);
  next.version = current.version + 1;
  next.updatedAt = new Date().toISOString();
  await saveQuestions(next);
  return { questions: next, ...diff };
}
