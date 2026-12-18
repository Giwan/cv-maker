import { PDFDocument } from "pdf-lib";
import { ANSWER_NO, ANSWER_YES, PRESENT } from "../src/constants/answers.ts";
import { ENV_VAR } from "../src/constants/environment.ts";
import {
  MIME_JPEG,
  MIME_JSON,
  MIME_PNG,
  PHOTO_MIME_TYPES,
} from "../src/constants/media.ts";
import { PDF_ATTACHMENT } from "../src/constants/pdf.ts";
import { QUESTION_TYPE, TRANSFORM } from "../src/constants/questions.ts";
import { QID } from "../src/constants/qids.ts";
import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import { resolveQuestionSet } from "../src/application/resolve-questions.ts";
import { DEFAULT_LOCALE } from "../src/constants/locale.ts";
import { isPresent } from "../src/guards.ts";
import { errorText } from "../src/locales.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { cvExportEnvelope } from "../src/pdf/data.ts";
import { toResume } from "../src/resume.ts";
import type { PdfRenderViewProvider } from "../src/types/application.ts";
import type {
  Question,
  QuestionSet,
  ResolvedQuestionSet,
} from "../src/types/questions.ts";
import type { ConceptFile } from "../src/types/session.ts";
import type { Resume } from "../src/types/resume.ts";
import { APP_VERSION } from "../src/version.ts";

export const FIXTURE_PHOTO_FILE = "fixture-photo.png";

const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const JPEG_BASE64 =
  "/9j/4AAQSkZJRgABAQAASABIAAD/4QBMRXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAAAaADAAQAAAABAAAAAQAAAAD/7QA4UGhvdG9zaG9wIDMuMAA4QklNBAQAAAAAAAA4QklNBCUAAAAAABDUHYzZjwCyBOmACZjs+EJ+/8AAEQgAAQABAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/bAEMAAgICAgICAwICAwUDAwMFBgUFBQUGCAYGBgYGCAoICAgICAgKCgoKCgoKCgwMDAwMDA4ODg4ODw8PDw8PDw8PD//bAEMBAgICBAQEBwQEBxALCQsQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEP/dAAQAAf/aAAwDAQACEQMRAD8A+mKKKK/Kz/QA/9k=";

function bytesFromBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

export const TINY_PNG = bytesFromBase64(PNG_BASE64);
export const TINY_JPEG = bytesFromBase64(JPEG_BASE64);

export function pngPhoto(): { bytes: Uint8Array; mime: string } {
  return { bytes: TINY_PNG, mime: MIME_PNG };
}

export function jpegPhoto(): { bytes: Uint8Array; mime: string } {
  return { bytes: TINY_JPEG, mime: MIME_JPEG };
}

function textQuestion(
  qid: string,
  label: string,
  map: string,
  extra: Partial<Question> = {},
): Question {
  return { qid, type: QUESTION_TYPE.text, label, map, ...extra };
}

function periodQuestion(): Question {
  return {
    qid: "period",
    type: QUESTION_TYPE.period,
    label: "Periode",
    map: "period",
  };
}

function nestedProjectGroup(): Question {
  return {
    qid: "projects",
    type: QUESTION_TYPE.group,
    label: "Projecten",
    map: "projects",
    repeatable: true,
    min: 0,
    max: 3,
    questions: [
      textQuestion("name", "Projectnaam", "name"),
      textQuestion("role", "Rol", "role"),
      periodQuestion(),
    ],
  };
}

function workGroup(): Question {
  return {
    qid: "work",
    type: QUESTION_TYPE.group,
    label: "Werkervaring",
    map: "work",
    repeatable: true,
    min: 0,
    max: 8,
    questions: [
      textQuestion("position", "Functietitel", "position"),
      textQuestion("name", "Werkgever", "name"),
      periodQuestion(),
      {
        qid: "highlights",
        type: QUESTION_TYPE.textarea,
        label: "Wat deed je daar?",
        map: "highlights",
        transform: TRANSFORM.lines,
      },
      nestedProjectGroup(),
    ],
  };
}

function educationGroup(): Question {
  return {
    qid: "education",
    type: QUESTION_TYPE.group,
    label: "Opleiding",
    map: "education",
    repeatable: true,
    min: 0,
    max: 6,
    questions: [
      textQuestion("institution", "Instelling", "institution"),
      textQuestion("studyType", "Opleiding", "studyType"),
      {
        qid: "diploma",
        type: QUESTION_TYPE.radio,
        label: "Diploma behaald?",
        map: "custom.diploma",
        options: [ANSWER_YES, ANSWER_NO],
      },
      {
        qid: "year",
        type: QUESTION_TYPE.year,
        label: "Afstudeerjaar",
        map: "endDate",
      },
    ],
  };
}

function languagesGroup(): Question {
  return {
    qid: "languages",
    type: QUESTION_TYPE.group,
    label: "Talen",
    map: "languages",
    repeatable: true,
    min: 0,
    max: 6,
    questions: [
      textQuestion("language", "Taal", "language"),
      {
        qid: "level",
        type: QUESTION_TYPE.rating,
        label: "Niveau",
        map: "fluency",
        options: ["Basis", "Redelijk", "Goed", "Zeer goed", "Moedertaal"],
      },
    ],
  };
}

function certificatesGroup(): Question {
  return {
    qid: "certificates",
    type: QUESTION_TYPE.group,
    label: "Certificaten",
    map: "certificates",
    repeatable: true,
    min: 0,
    max: 6,
    questions: [
      textQuestion("name", "Naam certificaat", "name"),
      textQuestion("issuer", "Uitgever", "issuer"),
      { qid: "date", type: QUESTION_TYPE.year, label: "Jaar", map: "date" },
    ],
  };
}

export function fixtureQuestions(): QuestionSet {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: "fixture-set",
    version: 7,
    title: "Synthetic fixture questions",
    locale: "nl-NL",
    updatedAt: "2026-01-01T00:00:00.000Z",
    steps: [
      {
        id: "fixture",
        title: "Fixture",
        questions: [
          textQuestion(QID.name, "Naam", "basics.name"),
          textQuestion("basics.label", "Functietitel", "basics.label"),
          textQuestion("basics.phone", "Telefoonnummer", "basics.phone"),
          textQuestion("basics.email", "E-mailadres", "basics.email"),
          textQuestion(
            "basics.location.city",
            "Woonplaats",
            "basics.location.city",
          ),
          {
            qid: "basics.summary",
            type: QUESTION_TYPE.textarea,
            label: "Profiel",
            map: "basics.summary",
          },
          {
            qid: "basics.driversLicense",
            type: QUESTION_TYPE.radio,
            label: "Rijbewijs",
            map: "basics.custom.driversLicense",
            options: [ANSWER_YES, ANSWER_NO],
          },
          {
            qid: "contact.preference",
            type: QUESTION_TYPE.select,
            label: "Contactvoorkeur",
            map: "basics.custom.contactPreference",
            options: ["Email", "Phone"],
          },
          {
            qid: "availability.year",
            type: QUESTION_TYPE.year,
            label: "Beschikbaar in jaar",
            map: "basics.custom.availableYear",
          },
          {
            qid: "availability.date",
            type: QUESTION_TYPE.date,
            label: "Beschikbaar vanaf",
            map: "basics.custom.availableDate",
          },
          {
            qid: "skills",
            type: QUESTION_TYPE.picklist,
            label: "Vaardigheden",
            map: "skills",
            options: ["Test automation", "Accessibility", "Documentation"],
            allowCustom: true,
          },
          {
            qid: QID.photo,
            type: QUESTION_TYPE.photo,
            label: "Foto",
            map: "basics.image",
            accept: PHOTO_MIME_TYPES,
          },
          workGroup(),
          educationGroup(),
          languagesGroup(),
          certificatesGroup(),
        ],
      },
    ],
  };
}

export function fixtureConcept(): ConceptFile {
  return {
    schemaVersion: SCHEMA_VERSION,
    questions: { id: "fixture-set", version: 7 },
    answers: {
      [QID.name]: "Ada Example",
      "basics.label": "Test Engineer",
      "basics.phone": "555-0100",
      "basics.email": "ada@example.invalid",
      "basics.location.city": "Example City",
      "basics.summary":
        "Synthetic profile line one\nSynthetic profile line two",
      "basics.driversLicense": ANSWER_YES,
      "contact.preference": "Email",
      "availability.year": "2027",
      "availability.date": "2027-01-15",
      skills: ["Test automation", "Accessibility", "Fixture analysis"],
      [QID.photo]: { file: FIXTURE_PHOTO_FILE, mime: MIME_PNG },
      work: [
        {
          position: "Senior Test Engineer",
          name: "Fixture Labs",
          period: { van: "2021-03-01", tot: PRESENT },
          highlights: "Built synthetic test suites\nLed quality reviews",
          projects: [
            {
              name: "Nested Alpha",
              role: "Lead",
              period: { van: "2022-01-01", tot: "2022-12-31" },
            },
            {
              name: "Nested Beta",
              role: "Advisor",
              period: { van: "2023-01-01", tot: PRESENT },
            },
          ],
        },
        {
          position: "Quality Analyst",
          name: "Example Works",
          period: { van: "2018-06-01", tot: "2021-02-28" },
          highlights: "Documented example defects",
          projects: [],
        },
      ],
      education: [
        {
          institution: "Example Institute",
          studyType: "Computer Science",
          diploma: ANSWER_YES,
          year: "2018",
        },
      ],
      languages: [
        { language: "Nederlands", level: "Moedertaal" },
        { language: "English", level: "Goed" },
      ],
      certificates: [
        {
          name: "Fixture Testing Certificate",
          issuer: "Example Board",
          date: "2024",
        },
      ],
    },
    ui: { lastStepId: "fixture" },
    meta: {
      createdAt: "2026-01-01T10:00:00.000Z",
      updatedAt: "2026-01-01T10:30:00.000Z",
      appVersion: APP_VERSION,
    },
  };
}

export function fixtureConceptWithoutPhoto(): ConceptFile {
  const concept = fixtureConcept();
  delete concept.answers[QID.photo];
  return concept;
}

export function resolvedFixtureQuestions(): ResolvedQuestionSet {
  return resolveQuestionSet(fixtureQuestions(), DEFAULT_LOCALE);
}

export function fixtureRenderView(): PdfRenderViewProvider {
  const questions = resolvedFixtureQuestions();
  return () => ({ questions, locale: DEFAULT_LOCALE });
}

export function fixtureResume(concept = fixtureConcept()): Resume {
  return toResume(concept, resolvedFixtureQuestions());
}

export function envelopePayload(concept: ConceptFile): string {
  return JSON.stringify(cvExportEnvelope(concept));
}

export async function pdfWithAttachments(
  dataPayload: string | null,
  attachments: Array<{ name: string; bytes: Uint8Array; mime?: string }> = [],
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([100, 100]);
  if (isPresent(dataPayload)) {
    await doc.attach(
      new TextEncoder().encode(dataPayload),
      PDF_ATTACHMENT.data,
      {
        mimeType: MIME_JSON,
      },
    );
  }
  for (const attachment of attachments) {
    await doc.attach(attachment.bytes, attachment.name, {
      mimeType: attachment.mime,
    });
  }
  return await doc.save();
}

export async function pdfWithConcept(
  concept: ConceptFile,
  attachments: Array<{ name: string; bytes: Uint8Array; mime?: string }> = [],
): Promise<Uint8Array> {
  return await pdfWithAttachments(envelopePayload(concept), attachments);
}

export async function errorMessage(
  action: () => Promise<unknown>,
): Promise<string> {
  try {
    await action();
    return "";
  } catch (error) {
    return errorText(error, UI_NL_NL);
  }
}

function restoreEnvironment(name: string, value: string | undefined): void {
  if (isPresent(value)) {
    Deno.env.set(name, value);
    return;
  }
  Deno.env.delete(name);
}

export async function withTempDirs(
  run: (paths: { dataDir: string; exportDir: string }) => Promise<void>,
): Promise<void> {
  const previousDataDir = Deno.env.get(ENV_VAR.dataDir);
  const previousExportDir = Deno.env.get(ENV_VAR.exportDir);
  const dataDir = await Deno.makeTempDir({ prefix: "char-pdf-data-" });
  const exportDir = await Deno.makeTempDir({ prefix: "char-pdf-export-" });
  Deno.env.set(ENV_VAR.dataDir, dataDir);
  Deno.env.set(ENV_VAR.exportDir, exportDir);
  try {
    await run({ dataDir, exportDir });
  } finally {
    restoreEnvironment(ENV_VAR.dataDir, previousDataDir);
    restoreEnvironment(ENV_VAR.exportDir, previousExportDir);
    await Deno.remove(dataDir, { recursive: true });
    await Deno.remove(exportDir, { recursive: true });
  }
}
