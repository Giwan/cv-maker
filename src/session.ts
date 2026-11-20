import {
  appDataDir,
  conceptPath,
  exportDir,
  joinPath,
  photoPath,
  questionsPath,
} from "./paths.ts";
import {
  type Concept,
  defaultQuestions,
  type Question,
  type QuestionSet,
} from "./questions.ts";
import { validateQuestionSet } from "./validate.ts";
import { toResume } from "./resume.ts";
import { renderPdf } from "./pdf.ts";
import { ensureDir, readJson, removeFile, writeJsonAtomic } from "./storage.ts";

/** Versie van de app; komt in `meta.appVersion` en in de export-envelope. */
export const APP_VERSION = "0.2.0";

export type ConceptFile = Concept;

export interface LoadedState {
  questions: QuestionSet;
  concept: ConceptFile | null;
  exportDirectory: string;
  appVersion: string;
}

export interface ImportSummary {
  questions: QuestionSet;
  added: string[];
  removed: string[];
  changed: string[];
}

export interface SessionResult {
  path: string;
  pageCount: number;
}

// ---------------------------------------------------------------------------
// Vragen
// ---------------------------------------------------------------------------

export async function loadQuestions(): Promise<QuestionSet> {
  const stored = await readJson<QuestionSet>(questionsPath());
  if (stored) {
    const errors = validateQuestionSet(stored);
    if (errors.length === 0) return stored;
  }
  return defaultQuestions();
}

export async function saveQuestions(questions: QuestionSet): Promise<void> {
  const errors = validateQuestionSet(questions);
  if (errors.length > 0) {
    throw new Error(`Ongeldig vragenbestand: ${errors[0].message}`);
  }
  await writeJsonAtomic(questionsPath(), questions);
}

// ---------------------------------------------------------------------------
// Concept
// ---------------------------------------------------------------------------

export async function loadConcept(): Promise<ConceptFile | null> {
  return await readJson<ConceptFile>(conceptPath());
}

export async function saveConcept(concept: ConceptFile): Promise<void> {
  if (!concept || typeof concept !== "object") {
    throw new Error("Ongeldig concept.");
  }
  await writeJsonAtomic(conceptPath(), concept);
}

function photoFileName(value: unknown): string | null {
  if (typeof value === "string" && value) return value;
  const file = (value as { file?: string } | null)?.file;
  return typeof file === "string" && file ? file : null;
}

export async function deletePhoto(name: string): Promise<void> {
  await removeFile(photoPath(name));
}

export async function clearConcept(): Promise<void> {
  const concept = await loadConcept();
  const photo = photoFileName(concept?.answers?.["basics.photo"]);
  if (photo) await deletePhoto(photo);
  await removeFile(conceptPath());
}

export async function loadState(): Promise<LoadedState> {
  return {
    questions: await loadQuestions(),
    concept: await loadConcept(),
    exportDirectory: exportDir(),
    appVersion: APP_VERSION,
  };
}

// ---------------------------------------------------------------------------
// Foto's
// ---------------------------------------------------------------------------

const ALLOWED_MIME = new Set(["image/jpeg", "image/png"]);
const MAX_PHOTO_BYTES = 5_000_000;

export async function savePhoto(
  bytes: Uint8Array,
  mime: string,
): Promise<{ file: string; mime: string }> {
  if (!ALLOWED_MIME.has(mime)) {
    throw new Error("Alleen JPEG- of PNG-foto's zijn toegestaan.");
  }
  if (bytes.byteLength > MAX_PHOTO_BYTES) {
    throw new Error("De foto is groter dan 5 MB.");
  }
  const extension = mime === "image/png" ? "png" : "jpg";
  const file = `foto-${Date.now()}.${extension}`;
  await ensureDir(appDataDir());
  await Deno.writeFile(photoPath(file), bytes);
  return { file, mime };
}

export async function loadPhoto(file: string): Promise<Uint8Array | null> {
  try {
    return await Deno.readFile(photoPath(file));
  } catch {
    return null;
  }
}

async function readPhotoFor(
  concept: ConceptFile,
): Promise<{ bytes: Uint8Array; mime: string } | undefined> {
  const file = photoFileName(concept.answers?.["basics.photo"]);
  if (!file) return undefined;
  try {
    const bytes = await Deno.readFile(photoPath(file));
    const mime = file.endsWith(".png") ? "image/png" : "image/jpeg";
    return { bytes, mime };
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------------------
// PDF
// ---------------------------------------------------------------------------

export interface RenderedPdf {
  bytes: Uint8Array;
  pageCount: number;
}

export async function renderSession(
  concept: ConceptFile,
  questions?: QuestionSet,
): Promise<RenderedPdf> {
  const set = questions ?? (await loadQuestions());
  const resume = toResume(concept, set);
  const photo = await readPhotoFor(concept);
  const result = await renderPdf(resume, photo);
  return { bytes: result.bytes, pageCount: result.pageCount };
}

function safeName(value: unknown): string {
  const name = String(value ?? "").trim() || "CV";
  return name.replace(/[\\/:*?"<>|]/g, "-").slice(0, 80);
}

export function timestamp(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${
    pad(now.getDate())
  } ${pad(now.getHours())}${pad(now.getMinutes())}`;
}

async function uniquePath(
  directory: string,
  base: string,
  extension: string,
): Promise<string> {
  await ensureDir(directory);
  let candidate = joinPath(directory, `${base}.${extension}`);
  let counter = 2;
  while (true) {
    try {
      await Deno.stat(candidate);
      candidate = joinPath(directory, `${base}-${counter}.${extension}`);
      counter += 1;
    } catch {
      return candidate;
    }
  }
}

export async function exportSession(
  concept: ConceptFile,
): Promise<SessionResult> {
  const { bytes, pageCount } = await renderSession(concept);
  const name = safeName(concept.answers?.["basics.name"]);
  const path = await uniquePath(
    exportDir(),
    `CV - ${name} - ${timestamp()}`,
    "pdf",
  );
  await Deno.writeFile(path, bytes);
  return { path, pageCount };
}

/** Exporteert en wist daarna het concept en de foto. */
export async function finishSession(
  concept: ConceptFile,
): Promise<SessionResult> {
  const result = await exportSession(concept);
  await clearConcept();
  return result;
}

// ---------------------------------------------------------------------------
// Import en export van vragen
// ---------------------------------------------------------------------------

interface QuestionExport {
  kind: "cv-maker-questions";
  schemaVersion: 1;
  exportedAt: string;
  source: { app: string; appVersion: string };
  questions: QuestionSet;
}

export async function exportQuestions(): Promise<{ path: string }> {
  const questions = await loadQuestions();
  const envelope: QuestionExport = {
    kind: "cv-maker-questions",
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    source: { app: "CV-maker", appVersion: APP_VERSION },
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

function collectQids(set: QuestionSet): Map<string, Question> {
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
  const before = collectQids(current);
  const after = collectQids(next);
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

/**
 * Leest een export-envelope (of een los vragenbestand), valideert en bewaart
 * het. Antwoorden blijven op `qid` in het concept staan: bestaande `qid`'s
 * hergebruiken hun antwoord, nieuwe beginnen leeg, verdwenen `qid`'s blijven
 * bewaard maar verschijnen niet meer in de wizard.
 */
export async function importQuestions(json: string): Promise<ImportSummary> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("Het bestand is geen geldige JSON.");
  }
  const envelope = parsed as { kind?: string; questions?: unknown };
  const candidate = envelope?.kind === "cv-maker-questions"
    ? envelope.questions
    : parsed;
  const errors = validateQuestionSet(candidate);
  if (errors.length > 0) {
    throw new Error(`Ongeldig vragenbestand: ${errors[0].message}`);
  }
  const next = candidate as QuestionSet;
  const current = await loadQuestions();
  const diff = diffQuestions(current, next);
  next.version = current.version + 1;
  next.updatedAt = new Date().toISOString();
  await saveQuestions(next);
  return { questions: next, ...diff };
}
