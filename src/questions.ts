import { ANSWER_NO, ANSWER_YES } from "./constants/answers.ts";
import {
  ACCOUNT_BALANCE_ICON_PATH,
  SCHOOL_ICON_PATH,
  WORKSPACE_PREMIUM_ICON_PATH,
} from "./constants/icons.ts";
import {
  BRITISH_ENGLISH_LOCALE,
  DUTCH_LOCALE,
  SUPPORTED_LOCALES,
} from "./constants/locale.ts";
import { MAX_PHOTO_BYTES, PHOTO_MIME_TYPES } from "./constants/media.ts";
import {
  EARLIEST_YEAR,
  LICENCE_DETAILS_QID,
  LICENCE_QID,
  YEARS_AHEAD,
} from "./constants/fields.ts";
import {
  DEFAULT_QUESTION_SET_CANONICAL_LOCALE,
  DEFAULT_QUESTION_SET_ID,
  INPUT_MODE,
  QUESTION_TYPE,
  QUESTION_VARIANT,
  TRANSFORM,
} from "./constants/questions.ts";
import { QID } from "./constants/qids.ts";
import { isPresent } from "./guards.ts";
import { RESUME_FIELD } from "./constants/resume.ts";
import { SCHEMA_VERSION } from "./constants/schema.ts";
import type { LocalisedText } from "./types/locale.ts";
import type {
  GroupQuestionOptions,
  Question,
  QuestionSet,
  QuestionSpec,
  Step,
} from "./types/questions.ts";

function both(nl: string, en: string): LocalisedText {
  return { [DUTCH_LOCALE]: nl, [BRITISH_ENGLISH_LOCALE]: en };
}

const YES_NO_OPTIONS: LocalisedText[] = [
  both(ANSWER_YES, "Yes"),
  both(ANSWER_NO, "No"),
];

const LANGUAGE_LEVEL_OPTIONS: LocalisedText[] = [
  both("Basis", "Basic"),
  both("Redelijk", "Fair"),
  both("Goed", "Good"),
  both("Zeer goed", "Very good"),
  both("Moedertaal", "Native"),
];

const DIPLOMA_QID = "diploma";

const CURRENT_YEAR = new Date().getFullYear();

function question(spec: QuestionSpec): Question {
  return { ...spec, map: spec.map ?? spec.qid };
}

function mappedTextQuestion(
  qid: string,
  label: LocalisedText,
  map: string,
  extra: Partial<Question> = {},
): Question {
  return question({ type: QUESTION_TYPE.text, qid, label, map, ...extra });
}

function textQuestion(
  qid: string,
  label: LocalisedText,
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
  title: LocalisedText,
  intro: LocalisedText,
  questions: Question[],
): Step {
  return { id, title, intro, questions };
}

function photoQuestion(): Question {
  return question({
    qid: QID.photo,
    type: QUESTION_TYPE.photo,
    label: both("Foto (optioneel)", "Photo (optional)"),
    help: both(
      "Wordt in de kop van je cv getoond.",
      "Shown in the resume header.",
    ),
    map: "basics.image",
    accept: PHOTO_MIME_TYPES,
    maxBytes: MAX_PHOTO_BYTES,
  });
}

function driversLicenseQuestion(): Question {
  return question({
    qid: LICENCE_QID,
    type: QUESTION_TYPE.radio,
    label: both("Heb je een rijbewijs?", "Do you have a driving licence?"),
    map: "basics.custom.driversLicense",
    options: YES_NO_OPTIONS,
  });
}

function driversLicenseDetailsQuestion(): Question {
  return mappedTextQuestion(
    LICENCE_DETAILS_QID,
    both(
      "Rijbewijs (optioneel)",
      "Driving licence (optional)",
    ),
    "basics.custom.driversLicenseDetails",
    {
      placeholder: both("Bijv. B, Nederland", "E.g. B, Netherlands"),
      help: both(
        "Vermeld de categorie en het land. Laat leeg als je geen rijbewijs hebt.",
        "State the category and country. Leave empty if you have no licence.",
      ),
    },
  );
}

function contactQuestions(): Question[] {
  return [
    textQuestion(
      QID.name,
      both("Volledige naam", "Full name"),
      {
        required: true,
      },
    ),
    textQuestion(
      QID.label,
      both("Functietitel / kopregel", "Job title / headline"),
      { placeholder: both("Bijv. Marketingmanager", "E.g. Marketing Manager") },
    ),
    textQuestion(QID.phone, both("Telefoonnummer", "Phone number"), {
      inputMode: INPUT_MODE.tel,
    }),
    textQuestion(QID.email, both("E-mailadres", "Email address"), {
      inputMode: INPUT_MODE.email,
    }),
    textQuestion(QID.city, both("Woonplaats", "City")),
    photoQuestion(),
    driversLicenseQuestion(),
    driversLicenseDetailsQuestion(),
  ];
}

function contactStep(): Step {
  return step(
    "contact",
    both("Contactgegevens", "Contact details"),
    both(
      "Hoe werkgevers je kunnen bereiken.",
      "How employers can reach you.",
    ),
    contactQuestions(),
  );
}

function summaryQuestion(): Question {
  return question({
    qid: QID.summary,
    type: QUESTION_TYPE.textarea,
    label: both(
      "Vertel kort iets over jezelf",
      "Tell us briefly about yourself",
    ),
    rows: 6,
    example: both(
      "Nederlandse arts en voorvechtster van vrouwenrechten en vrede. Ik was de eerste vrouw die in Nederland geneeskunde studeerde en als arts aan de slag ging. Daarna engageerde ik me voor het kiesrecht van vrouwen en werd ik lid van de Tweede Kamer. Ik zet mijn ervaring graag in voor een rechtvaardige samenleving.",
      "Dutch physician and campaigner for women's rights and peace. I was the first woman to study medicine in the Netherlands and practise as a doctor. I later campaigned for women's suffrage and became a member of parliament. I would gladly put my experience to work for a fairer society.",
    ),
  });
}

function profileStep(): Step {
  return step(
    "profiel",
    both("Profiel", "Profile"),
    both(
      "Een korte samenvatting van wie je bent en wat je zoekt.",
      "A short summary of who you are and what you are looking for.",
    ),
    [summaryQuestion()],
  );
}

function workGroup(): Question {
  return groupQuestion({
    qid: "work",
    label: both("Werkervaring", "Work experience"),
    map: "work",
    addLabel: both("Werkervaring toevoegen", "Add work experience"),
    max: 8,
    questions: [
      textQuestion("position", both("Functietitel", "Job title")),
      textQuestion("name", both("Werkgever", "Employer")),
      question({
        qid: "period",
        type: QUESTION_TYPE.period,
        label: both("Periode", "Period"),
      }),
      question({
        qid: QID.highlights,
        type: QUESTION_TYPE.textarea,
        label: both("Wat deed je daar?", "What did you do there?"),
        help: both("Eén regel per punt.", "One line per bullet."),
        transform: TRANSFORM.lines,
      }),
    ],
  });
}

function workStep(): Step {
  return step(
    "werk",
    both("Werkervaring", "Work experience"),
    both(
      "Voeg je functies toe, van nieuw naar oud.",
      "Add your roles, newest first.",
    ),
    [workGroup()],
  );
}

function educationGroup(): Question {
  return groupQuestion({
    qid: "education",
    label: both("Opleiding", "Education"),
    map: "education",
    addLabel: both("Opleiding toevoegen", "Add education"),
    max: 6,
    columns: 1,
    questions: [
      textQuestion("studyType", both("Opleiding", "Course of study")),
      textQuestion("institution", both("Instelling", "Institution")),
      question({
        qid: DIPLOMA_QID,
        type: QUESTION_TYPE.radio,
        label: both("Diploma behaald?", "Did you graduate?"),
        map: "custom.diploma",
        options: YES_NO_OPTIONS,
        variant: QUESTION_VARIANT.switch,
        rowGroup: "graduation",
        icon: SCHOOL_ICON_PATH,
      }),
      question({
        qid: "year",
        type: QUESTION_TYPE.year,
        label: both("Afstudeerjaar", "Graduation year"),
        help: both(
          "Vul een jaartal van vier cijfers in.",
          "Enter a four-digit year.",
        ),
        map: RESUME_FIELD.endDate,
        min: EARLIEST_YEAR,
        max: CURRENT_YEAR + YEARS_AHEAD,
        rowGroup: "graduation",
        visibility: { dependsOn: DIPLOMA_QID, hiddenWhen: ANSWER_NO },
      }),
    ],
  });
}

function educationStep(): Step {
  return step(
    "opleiding",
    both("Opleiding", "Education"),
    both("Je opleiding en diploma's.", "Your education and diplomas."),
    [educationGroup()],
  );
}

function skillsQuestion(): Question {
  return question({
    qid: QID.skills,
    type: QUESTION_TYPE.textarea,
    label: both("Vaardigheden", "Skills"),
    help: both(
      "Eén vaardigheid per regel. Bijvoorbeeld: Projectmanagement, Python.",
      "Write one skill on each line. For example: Project management, Python.",
    ),
    placeholder: both(
      "Bijv. Projectmanagement\nPython\nCommunicatie",
      "E.g. Project management\nPython\nCommunication",
    ),
    transform: TRANSFORM.skills,
    rows: 4,
  });
}

function languagesGroup(): Question {
  return groupQuestion({
    qid: "languages",
    label: both("Talen", "Languages"),
    map: "languages",
    addLabel: both("Taal toevoegen", "Add language"),
    max: 6,
    questions: [
      textQuestion("language", both("Taal", "Language")),
      question({
        qid: "level",
        type: QUESTION_TYPE.select,
        label: both("Niveau", "Level"),
        map: "fluency",
        options: LANGUAGE_LEVEL_OPTIONS,
      }),
    ],
  });
}

function skillsStep(): Step {
  return step(
    "vaardigheden",
    both("Vaardigheden & talen", "Skills & languages"),
    both(
      "Wat kun je goed, en welke talen spreek je?",
      "What are you good at, and which languages do you speak?",
    ),
    [skillsQuestion(), languagesGroup()],
  );
}

function certificatesGroup(): Question {
  return groupQuestion({
    qid: "certificates",
    label: both("Certificaten", "Certificates"),
    map: "certificates",
    addLabel: both("Certificaat toevoegen", "Add certificate"),
    max: 6,
    columns: 3,
    questions: [
      textQuestion(
        "name",
        both("Naam certificaat of cursus", "Certificate or course name"),
        { icon: WORKSPACE_PREMIUM_ICON_PATH, span: 3 },
      ),
      textQuestion(
        "issuer",
        both("Uitgevende organisatie", "Issuing organisation"),
        {
          icon: ACCOUNT_BALANCE_ICON_PATH,
          span: 2,
        },
      ),
      question({
        qid: "date",
        type: QUESTION_TYPE.year,
        label: both("Jaar", "Year"),
        span: 1,
      }),
    ],
  });
}

function certificatesStep(): Step {
  return step(
    "certificaten",
    both("Certificaten", "Certificates"),
    both(
      "Certificaten en cursussen die je sollicitatie versterken.",
      "Certificates and courses that strengthen your application.",
    ),
    [certificatesGroup()],
  );
}

function finishStep(): Step {
  return step(
    "afronden",
    both("Afronden", "Finish"),
    both(
      "Controleer je gegevens en maak de PDF.",
      "Check your details and create the PDF.",
    ),
    [],
  );
}

export function defaultQuestions(): QuestionSet {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: DEFAULT_QUESTION_SET_ID,
    version: 1,
    title: both("CV-Maker standaardvragen", "CV-Maker standard questions"),
    locale: DEFAULT_QUESTION_SET_CANONICAL_LOCALE,
    locales: [...SUPPORTED_LOCALES],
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
