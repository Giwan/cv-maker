import { ANSWER_NO, ANSWER_YES } from "./constants/answers.ts";
import { MAX_PHOTO_BYTES, PHOTO_MIME_TYPES } from "./constants/media.ts";
import {
  DEFAULT_ANSWER_PLACEHOLDER,
  DEFAULT_YEAR_PLACEHOLDER,
  LICENCE_DETAILS_QID,
  LICENCE_QID,
} from "./constants/fields.ts";
import { INPUT_MODE, QUESTION_TYPE, TRANSFORM } from "./constants/questions.ts";
import { QID } from "./constants/qids.ts";
import { isPresent } from "./guards.ts";
import { RESUME_FIELD } from "./constants/resume.ts";
import { SCHEMA_VERSION } from "./constants/schema.ts";
import { CV_SECTION } from "./constants/sections.ts";
import { APP_LOCALE } from "./constants/locale.ts";
import type {
  GroupQuestionOptions,
  Question,
  QuestionSet,
  QuestionSpec,
  Step,
} from "./types/questions.ts";

export const LANGUAGE_LEVELS = [
  "Basis",
  "Redelijk",
  "Goed",
  "Zeer goed",
  "Moedertaal",
];

const CURRENT_YEAR = new Date().getFullYear();

const EARLIEST_YEAR = 1950;

const YEARS_AHEAD = 6;

function question(spec: QuestionSpec): Question {
  return { ...spec, map: spec.map ?? spec.qid };
}

function mappedTextQuestion(
  qid: string,
  label: string,
  map: string,
  extra: Partial<Question> = {},
): Question {
  return question({ type: QUESTION_TYPE.text, qid, label, map, ...extra });
}

function textQuestion(
  qid: string,
  label: string,
  extra: Partial<Question> = {},
): Question {
  return mappedTextQuestion(qid, label, qid, extra);
}

function groupQuestion(options: GroupQuestionOptions): Question {
  const { columns, ...rest } = options;
  return {
    type: QUESTION_TYPE.group,
    repeatable: true,
    min: 0,
    ...(isPresent(columns) ? { columns } : {}),
    ...rest,
  };
}

function step(
  id: string,
  title: string,
  intro: string,
  questions: Question[],
): Step {
  return { id, title, intro, questions };
}

function photoQuestion(): Question {
  return question({
    qid: QID.photo,
    type: QUESTION_TYPE.photo,
    label: "Foto",
    help: "Een vierkante foto wordt automatisch rond bijgesneden.",
    map: "basics.image",
    accept: PHOTO_MIME_TYPES,
    maxBytes: MAX_PHOTO_BYTES,
  });
}

function driversLicenseQuestion(): Question {
  return question({
    qid: LICENCE_QID,
    type: QUESTION_TYPE.radio,
    label: "Heb je een rijbewijs?",
    map: "basics.custom.driversLicense",
    options: [ANSWER_YES, ANSWER_NO],
  });
}

function driversLicenseDetailsQuestion(): Question {
  return mappedTextQuestion(
    LICENCE_DETAILS_QID,
    "Welk rijbewijs en uit welk land?",
    "basics.custom.driversLicenseDetails",
    {
      placeholder: "Bijv. B, Nederland",
      help:
        "Vermeld de categorie en het land. Laat leeg als je geen rijbewijs hebt.",
    },
  );
}

function contactQuestions(): Question[] {
  return [
    textQuestion(QID.name, "Wat is je volledige naam?", {
      placeholder: DEFAULT_ANSWER_PLACEHOLDER,
      required: true,
    }),
    textQuestion("basics.label", "Wat is je functietitel?", {
      placeholder: "Bijv. Marketingmanager",
    }),
    textQuestion("basics.phone", "Telefoonnummer", {
      placeholder: DEFAULT_ANSWER_PLACEHOLDER,
      inputMode: INPUT_MODE.tel,
    }),
    textQuestion("basics.email", "E-mailadres", {
      placeholder: DEFAULT_ANSWER_PLACEHOLDER,
      inputMode: INPUT_MODE.email,
    }),
    textQuestion("basics.location.city", "Woonplaats", {
      placeholder: DEFAULT_ANSWER_PLACEHOLDER,
    }),
    photoQuestion(),
    driversLicenseQuestion(),
    driversLicenseDetailsQuestion(),
  ];
}

function contactStep(): Step {
  return step(
    "contact",
    "Contactgegevens",
    "Je naam en hoe de werkgever je kan bereiken.",
    contactQuestions(),
  );
}

function summaryQuestion(): Question {
  return question({
    qid: QID.summary,
    type: QUESTION_TYPE.textarea,
    label: "Vertel kort iets over jezelf",
    placeholder: DEFAULT_ANSWER_PLACEHOLDER,
  });
}

function profileStep(): Step {
  return step(
    "profiel",
    CV_SECTION.profile,
    "Een korte samenvatting van wie je bent en wat je zoekt.",
    [summaryQuestion()],
  );
}

function workGroup(): Question {
  return groupQuestion({
    qid: "work",
    label: CV_SECTION.work,
    map: "work",
    addLabel: "Werkervaring toevoegen",
    max: 8,
    questions: [
      textQuestion("position", "Functietitel"),
      textQuestion("name", "Werkgever"),
      question({
        qid: "period",
        type: QUESTION_TYPE.period,
        label: "Periode",
      }),
      question({
        qid: "highlights",
        type: QUESTION_TYPE.textarea,
        label: "Wat deed je daar?",
        help: "Eén regel per punt.",
        transform: TRANSFORM.lines,
      }),
    ],
  });
}

function workStep(): Step {
  return step(
    "werk",
    CV_SECTION.work,
    "Voeg je functies toe, van nieuw naar oud.",
    [workGroup()],
  );
}

function educationGroup(): Question {
  return groupQuestion({
    qid: "education",
    label: CV_SECTION.education,
    map: "education",
    addLabel: "Opleiding toevoegen",
    max: 6,
    questions: [
      textQuestion("institution", "Instelling"),
      textQuestion("studyType", "Opleiding"),
      question({
        qid: "diploma",
        type: QUESTION_TYPE.radio,
        label: "Diploma behaald?",
        map: "custom.diploma",
        options: [ANSWER_YES, ANSWER_NO],
      }),
      question({
        qid: "year",
        type: QUESTION_TYPE.year,
        label: "Afstudeerjaar",
        placeholder: DEFAULT_YEAR_PLACEHOLDER,
        help: "Vul een jaartal van vier cijfers in.",
        map: RESUME_FIELD.endDate,
        min: EARLIEST_YEAR,
        max: CURRENT_YEAR + YEARS_AHEAD,
      }),
    ],
  });
}

function educationStep(): Step {
  return step(
    "opleiding",
    CV_SECTION.education,
    "Je opleiding en diploma's.",
    [educationGroup()],
  );
}

function skillsQuestion(): Question {
  return question({
    qid: "skills",
    type: QUESTION_TYPE.textarea,
    label: CV_SECTION.skills,
    help: "Eén vaardigheid per regel. Bijvoorbeeld: Projectmanagement, Python.",
    placeholder: "Bijv. Projectmanagement\nPython\nCommunicatie",
    transform: TRANSFORM.skills,
    rows: 4,
  });
}

function languagesGroup(): Question {
  return groupQuestion({
    qid: "languages",
    label: CV_SECTION.languages,
    map: "languages",
    addLabel: "Taal toevoegen",
    max: 6,
    questions: [
      textQuestion("language", "Taal"),
      question({
        qid: "level",
        type: QUESTION_TYPE.rating,
        label: "Niveau",
        map: "fluency",
        options: LANGUAGE_LEVELS,
      }),
    ],
  });
}

function skillsStep(): Step {
  return step(
    "vaardigheden",
    "Vaardigheden en talen",
    "Wat kun je goed, en welke talen spreek je?",
    [skillsQuestion(), languagesGroup()],
  );
}

function certificatesGroup(): Question {
  return groupQuestion({
    qid: "certificates",
    label: CV_SECTION.certificates,
    map: "certificates",
    addLabel: "Certificaat toevoegen",
    max: 6,
    columns: 3,
    questions: [
      textQuestion("name", "Naam certificaat"),
      textQuestion("issuer", "Uitgever"),
      question({ qid: "date", type: QUESTION_TYPE.year, label: "Jaar" }),
    ],
  });
}

function certificatesStep(): Step {
  return step(
    "certificaten",
    CV_SECTION.certificates,
    "Certificaten en cursussen die je hebt afgerond.",
    [certificatesGroup()],
  );
}

function finishStep(): Step {
  return step(
    "afronden",
    "Afronden",
    "Controleer je gegevens en maak de PDF.",
    [],
  );
}

export function defaultQuestions(): QuestionSet {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: "nl-standaard",
    version: 1,
    title: "CV-Maker standaardvragen",
    locale: APP_LOCALE,
    updatedAt: new Date().toISOString(),
    steps: [
      contactStep(),
      profileStep(),
      workStep(),
      educationStep(),
      skillsStep(),
      certificatesStep(),
      finishStep(),
    ],
  };
}
