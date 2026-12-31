import { assert, assertEquals, assertIncludes } from "./assert.ts";
import { resolveQuestionSet } from "../src/application/resolve-questions.ts";
import { DUTCH_LOCALE } from "../src/constants/locale.ts";
import { defaultQuestions } from "../src/questions.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import type { Concept } from "../src/types/questions.ts";
import { toResume } from "../src/resume.ts";

const questions = resolveQuestionSet(defaultQuestions(), DUTCH_LOCALE);

const concept: Concept = {
  schemaVersion: 1,
  questions: { id: "nl-standaard", version: 1 },
  ui: { lastStepId: "contact" },
  meta: {
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    appVersion: "0.2.0",
  },
  answers: {
    "basics.name": "Ada Lovelace",
    "basics.label": "Analist",
    "basics.phone": "0612345678",
    "basics.email": "ada@example.com",
    "basics.location.city": "Utrecht",
    "basics.photo": { file: "foto.png", mime: "image/png" },
    "basics.driversLicense": "Ja",
    "basics.driversLicenseDetails": "B — Nederland",
    "basics.summary": "Ik analyseer graag.",
    work: [
      {
        position: "Analist",
        name: "Acme",
        period: { van: "2020-01", tot: "heden" },
        highlights: "Een\nTwee",
      },
    ],
    education: [
      {
        institution: "Universiteit",
        studyType: "Master",
        diploma: "Ja",
        year: "2017",
      },
    ],
    skills: "Python\nSQL",
    languages: [
      { language: "Nederlands", level: 5 },
      { language: "Engels", level: 4 },
    ],
    certificates: [{ name: "PMP", issuer: "PMI", date: "2022" }],
  },
};

Deno.test("toResume mapt de basisgegevens", () => {
  const resume = toResume(concept, questions);
  assertEquals(resume.basics.name, "Ada Lovelace");
  assertEquals(resume.basics.label, "Analist");
  assertEquals(resume.basics.phone, "0612345678");
  assertEquals(resume.basics.email, "ada@example.com");
  assertEquals(
    (resume.basics.location as Record<string, unknown>).city,
    "Utrecht",
  );
  assertEquals(resume.basics.summary, "Ik analyseer graag.");
  assertIncludes(String(resume.basics.image), "foto.png");
  assertIncludes(
    String((resume.basics.custom as Record<string, unknown>).photoPath),
    "foto.png",
  );
});

Deno.test("toResume mapt het rijbewijs", () => {
  const resume = toResume(concept, questions);
  const custom = resume.basics.custom as Record<string, unknown>;
  assertEquals(custom.driversLicense, "Ja");
  assertEquals(custom.driversLicenseDetails, "B — Nederland");
});

Deno.test("toResume laat endDate weg bij heden", () => {
  const resume = toResume(concept, questions);
  const work = resume.work?.[0] as Record<string, unknown>;
  assertEquals(work.startDate, "2020-01");
  assert(!("endDate" in work), "endDate hoort te ontbreken bij heden");
});

Deno.test("toResume splitst highlights op regels", () => {
  const resume = toResume(concept, questions);
  const work = resume.work?.[0] as Record<string, unknown>;
  assertEquals(work.highlights, ["Een", "Twee"]);
});

Deno.test("toResume mapt opleiding", () => {
  const resume = toResume(concept, questions);
  const education = resume.education?.[0] as Record<string, unknown>;
  assertEquals(education.institution, "Universiteit");
  assertEquals(education.studyType, "Master");
  assertEquals(education.endDate, "2017");
  assertEquals(
    (education.custom as Record<string, unknown>).diploma,
    "Ja",
  );
});

Deno.test("toResume mapt vaardigheden als objecten", () => {
  const resume = toResume(concept, questions);
  assertEquals(resume.skills, [{ name: "Python" }, { name: "SQL" }]);
});

Deno.test("toResume mapt talen met niveau en label", () => {
  const resume = toResume(concept, questions);
  const languages = resume.languages ?? [];
  assertEquals(languages[0].language, "Nederlands");
  assertEquals(languages[0].fluency, "Moedertaal");
  assertEquals((languages[0].custom as Record<string, unknown>).level, 5);
  assertEquals(languages[1].fluency, "Zeer goed");
});

Deno.test("toResume accepteert een talniveau als label", () => {
  const metLabel: Concept = {
    ...concept,
    answers: {
      ...concept.answers,
      languages: [{ language: "Duits", level: "Redelijk" }],
    },
  };
  const resume = toResume(metLabel, questions);
  const language = (resume.languages ?? [])[0];
  assertEquals(language.fluency, "Redelijk");
  assertEquals((language.custom as Record<string, unknown>).level, 2);
});

Deno.test("toResume accepteert een foto als losse bestandsnaam", () => {
  const metPad: Concept = {
    ...concept,
    answers: { ...concept.answers, "basics.photo": "foto-2.png" },
  };
  const resume = toResume(metPad, questions);
  assertIncludes(String(resume.basics.image), "foto-2.png");
});

Deno.test("toResume mapt certificaten", () => {
  const resume = toResume(concept, questions);
  const certificates = resume.certificates?.[0] as Record<string, unknown>;
  assertEquals(certificates.name, "PMP");
  assertEquals(certificates.issuer, "PMI");
  assertEquals(certificates.date, "2022");
});

Deno.test("toResume laat lege secties weg", () => {
  const leeg: Concept = {
    ...concept,
    answers: { "basics.name": "Alleen een naam" },
  };
  const resume = toResume(leeg, questions);
  assert(!("work" in resume), "lege work hoort te ontbreken");
  assert(!("skills" in resume), "lege skills hoort te ontbreken");
  assert(!("languages" in resume), "lege languages hoort te ontbreken");
});

function findQuestion(
  set: ReturnType<typeof defaultQuestions>,
  qid: string,
) {
  for (const step of set.steps) {
    for (const question of step.questions) {
      if (question.qid === qid) return question;
      const children = (question as { questions?: typeof step.questions })
        .questions ?? [];
      for (const child of children) {
        if (child.qid === qid) return child;
      }
    }
  }
  throw new Error(`vraag '${qid}' ontbreekt in de testfixture`);
}

Deno.test("toResume: ignores a period that is not a record", () => {
  const metPeriode: Concept = {
    ...concept,
    answers: {
      ...concept.answers,
      work: [{ position: "Analist", name: "Acme", period: "2020" }],
    },
  };
  const resume = toResume(metPeriode, questions);
  const work = resume.work?.[0] as Record<string, unknown>;
  assertEquals(work.position, "Analist");
  assert(
    !("startDate" in work),
    "a plain period string must not produce a startDate",
  );
});

Deno.test("toResume: ignores a photo answer without a file name", () => {
  const zonderBestand: Concept = {
    ...concept,
    answers: { ...concept.answers, "basics.photo": { mime: "image/png" } },
  };
  const resume = toResume(zonderBestand, questions);
  assert(
    !("image" in resume.basics),
    "a photo without a file name must not be mapped",
  );
});

Deno.test("toResume: ignores a photo question without a map", () => {
  const set = defaultQuestions();
  const foto = findQuestion(set, "basics.photo");
  delete (foto as { map?: string }).map;
  const resume = toResume(concept, resolveQuestionSet(set, DUTCH_LOCALE));
  assert(
    !("image" in resume.basics),
    "a photo question without a map must not be mapped",
  );
});

Deno.test("toResume: falls back when a picklist answer is not an array", () => {
  const set = defaultQuestions();
  const label = findQuestion(set, "basics.label");
  (label as { type: string }).type = QUESTION_TYPE.picklist;
  const resume = toResume(concept, resolveQuestionSet(set, DUTCH_LOCALE));
  assertEquals(
    resume.basics.label,
    "Analist",
    "a non-array picklist answer must fall back to the raw value",
  );
});

Deno.test("toResume: ignores a plain question without a map", () => {
  const set = defaultQuestions();
  const label = findQuestion(set, "basics.label");
  delete (label as { map?: string }).map;
  const resume = toResume(concept, resolveQuestionSet(set, DUTCH_LOCALE));
  assert(
    !("label" in resume.basics),
    "a question without a map must not be mapped",
  );
});

Deno.test("toResume: ignores a group question without a map", () => {
  const set = defaultQuestions();
  const group = findQuestion(set, "work");
  delete (group as { map?: string }).map;
  const resume = toResume(concept, resolveQuestionSet(set, DUTCH_LOCALE));
  assert(
    !("work" in resume),
    "a group without a map must not be mapped",
  );
});

Deno.test("toResume: skips group entries that are not records", () => {
  const metTekst: Concept = {
    ...concept,
    answers: { ...concept.answers, work: ["losse tekst"] },
  };
  const resume = toResume(metTekst, questions);
  assert(
    !("work" in resume),
    "non-record group entries must be skipped",
  );
});
