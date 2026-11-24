import { ANSWER_NO, ANSWER_YES } from "./constants/answers.ts";
import { MAX_PHOTO_BYTES, PHOTO_MIME_TYPES } from "./constants/media.ts";
import { QUESTION_TYPE, TRANSFORM } from "./constants/questions.ts";
import { QID } from "./constants/qids.ts";
import { isPresent } from "./guards.ts";
import { SCHEMA_VERSION } from "./constants/schema.ts";
import type { Question, QuestionSet, Step } from "./types/questions.ts";

export const LANGUAGE_LEVELS = [
  "Basis",
  "Redelijk",
  "Goed",
  "Zeer goed",
  "Moedertaal",
];

const ANSWER_PLACEHOLDER = "Jouw antwoord";

const CURRENT_YEAR = new Date().getFullYear();

const EARLIEST_YEAR = 1950;

const YEARS_AHEAD = 6;

function textQuestion(
  qid: string,
  label: string,
  map: string,
  extra: Partial<Question> = {},
): Question {
  return { qid, type: QUESTION_TYPE.text, label, map, ...extra };
}

function groupQuestion(options: {
  qid: string;
  label: string;
  map: string;
  addLabel: string;
  max: number;
  questions: Question[];
  columns?: number;
}): Question {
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
  return {
    qid: QID.photo,
    type: QUESTION_TYPE.photo,
    label: "Foto",
    help: "Een vierkante foto wordt automatisch rond bijgesneden.",
    map: "basics.image",
    accept: PHOTO_MIME_TYPES,
    maxBytes: MAX_PHOTO_BYTES,
  };
}

function driversLicenseQuestion(): Question {
  return {
    qid: "basics.driversLicense",
    type: QUESTION_TYPE.radio,
    label: "Heb je een rijbewijs?",
    map: "basics.custom.driversLicense",
    options: [ANSWER_YES, ANSWER_NO],
  };
}

function driversLicenseDetailsQuestion(): Question {
  return textQuestion(
    "basics.driversLicenseDetails",
    "Welk rijbewijs en uit welk land?",
    "basics.custom.driversLicenseDetails",
    {
      placeholder: "Bijv. B — Nederland",
      help:
        "Vermeld de categorie en het land. Laat leeg als je geen rijbewijs hebt.",
    },
  );
}

function contactQuestions(): Question[] {
  return [
    textQuestion(QID.name, "Wat is je volledige naam?", "basics.name", {
      placeholder: ANSWER_PLACEHOLDER,
      required: true,
    }),
    textQuestion("basics.label", "Wat is je functietitel?", "basics.label", {
      placeholder: "Bijv. Marketingmanager",
    }),
    textQuestion("basics.phone", "Telefoonnummer", "basics.phone", {
      placeholder: ANSWER_PLACEHOLDER,
      inputMode: "tel",
    }),
    textQuestion("basics.email", "E-mailadres", "basics.email", {
      placeholder: ANSWER_PLACEHOLDER,
      inputMode: "email",
    }),
    textQuestion("basics.location.city", "Woonplaats", "basics.location.city", {
      placeholder: ANSWER_PLACEHOLDER,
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
  return {
    qid: "basics.summary",
    type: QUESTION_TYPE.textarea,
    label: "Vertel kort iets over jezelf",
    placeholder: ANSWER_PLACEHOLDER,
    map: "basics.summary",
  };
}

function profileStep(): Step {
  return step(
    "profiel",
    "Profiel",
    "Een korte samenvatting van wie je bent en wat je zoekt.",
    [summaryQuestion()],
  );
}

function workGroup(): Question {
  return groupQuestion({
    qid: "work",
    label: "Werkervaring",
    map: "work",
    addLabel: "Werkervaring toevoegen",
    max: 8,
    questions: [
      textQuestion("position", "Functietitel", "position"),
      textQuestion("name", "Werkgever", "name"),
      {
        qid: "period",
        type: QUESTION_TYPE.period,
        label: "Periode",
        map: "period",
      },
      {
        qid: "highlights",
        type: QUESTION_TYPE.textarea,
        label: "Wat deed je daar?",
        help: "Eén regel per punt.",
        map: "highlights",
        transform: TRANSFORM.lines,
      },
    ],
  });
}

function workStep(): Step {
  return step(
    "werk",
    "Werkervaring",
    "Voeg je functies toe, van nieuw naar oud.",
    [workGroup()],
  );
}

function educationGroup(): Question {
  return groupQuestion({
    qid: "education",
    label: "Opleiding",
    map: "education",
    addLabel: "Opleiding toevoegen",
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
        placeholder: "JJJJ",
        help: "Vul een jaartal van vier cijfers in.",
        map: "endDate",
        min: EARLIEST_YEAR,
        max: CURRENT_YEAR + YEARS_AHEAD,
      },
    ],
  });
}

function educationStep(): Step {
  return step(
    "opleiding",
    "Opleiding",
    "Je hoogst afgeronde opleidingen.",
    [educationGroup()],
  );
}

function skillsQuestion(): Question {
  return {
    qid: "skills",
    type: QUESTION_TYPE.textarea,
    label: "Vaardigheden",
    help: "Eén vaardigheid per regel. Bijvoorbeeld: Projectmanagement, Python.",
    placeholder: "Bijv. Projectmanagement\nPython\nCommunicatie",
    map: "skills",
    transform: TRANSFORM.skills,
    rows: 4,
  };
}

function languagesGroup(): Question {
  return groupQuestion({
    qid: "languages",
    label: "Talen",
    map: "languages",
    addLabel: "Taal toevoegen",
    max: 6,
    questions: [
      textQuestion("language", "Taal", "language"),
      {
        qid: "level",
        type: QUESTION_TYPE.rating,
        label: "Niveau",
        map: "fluency",
        options: LANGUAGE_LEVELS,
      },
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
    label: "Certificaten",
    map: "certificates",
    addLabel: "Certificaat toevoegen",
    max: 6,
    columns: 3,
    questions: [
      textQuestion("name", "Naam certificaat", "name"),
      textQuestion("issuer", "Uitgever", "issuer"),
      { qid: "date", type: QUESTION_TYPE.year, label: "Jaar", map: "date" },
    ],
  });
}

function certificatesStep(): Step {
  return step(
    "certificaten",
    "Certificaten",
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
    title: "CV-maker standaardvragen",
    locale: "nl-NL",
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
