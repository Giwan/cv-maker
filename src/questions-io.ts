import { timestamp } from "./naming.ts";
import { exportDir } from "./paths.ts";
import { uniquePath } from "./storage.ts";
import { loadQuestions, saveQuestions } from "./store/questions.ts";
import type { Question, QuestionSet } from "./types/questions.ts";
import type { ImportSummary, QuestionExport } from "./types/session.ts";
import { validateQuestionSet } from "./validate.ts";
import { APP_NAME, APP_VERSION } from "./version.ts";

export async function exportQuestions(): Promise<{ path: string }> {
  const questions = await loadQuestions();
  const envelope: QuestionExport = {
    kind: "cv-maker-questions",
    schemaVersion: 1,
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

/**
 * Verzamelt alle vragen op hun volledige `qid`-pad, zodat geneste groepen
 * uniek te vergelijken zijn.
 */
function collectQuestionIds(set: QuestionSet): Map<string, Question> {
  const result = new Map<string, Question>();
  const walk = (questions: Question[], prefix: string): void => {
    for (const question of questions) {
      const key = prefix ? `${prefix}/${question.qid}` : question.qid;
      result.set(key, question);
      if (question.type === "group" && question.questions) {
        walk(question.questions, key);
      }
    }
  };
  for (const step of set.steps) walk(step.questions, "");
  return result;
}

/** Vergelijkt het huidige en het nieuwe vragenbestand op `qid`. */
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
    throw new Error("Het bestand is geen geldige JSON.");
  }
}

/** Accepteert zowel een export-envelop als een los vragenbestand. */
function unwrapQuestionSet(parsed: unknown): unknown {
  const envelope = parsed as { kind?: string; questions?: unknown };
  return envelope?.kind === "cv-maker-questions" ? envelope.questions : parsed;
}

function asValidQuestionSet(candidate: unknown): QuestionSet {
  const errors = validateQuestionSet(candidate);
  if (errors.length > 0) {
    throw new Error(`Ongeldig vragenbestand: ${errors[0].message}`);
  }
  return candidate as QuestionSet;
}

/**
 * Leest een export-envelop (of een los vragenbestand), valideert en bewaart
 * het. Antwoorden blijven op `qid` in het concept staan: bestaande `qid`'s
 * hergebruiken hun antwoord, nieuwe beginnen leeg, verdwenen `qid`'s blijven
 * bewaard maar verschijnen niet meer in de wizard.
 */
export async function importQuestions(json: string): Promise<ImportSummary> {
  const next = asValidQuestionSet(unwrapQuestionSet(parseImportPayload(json)));
  const current = await loadQuestions();
  const diff = diffQuestions(current, next);
  next.version = current.version + 1;
  next.updatedAt = new Date().toISOString();
  await saveQuestions(next);
  return { questions: next, ...diff };
}
