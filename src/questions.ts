/**
 * Vraagdefinities en de standaardset. Het contract staat in
 * `docs/Datamodel CV-maker.md`.
 */

export type QuestionType =
  | "text"
  | "textarea"
  | "radio"
  | "picklist"
  | "period"
  | "photo"
  | "rating"
  | "group";

export interface Question {
  qid: string;
  type: QuestionType;
  label: string;
  help?: string;
  placeholder?: string;
  required?: boolean;
  map?: string;
  options?: string[];
  allowCustom?: boolean;
  repeatable?: boolean;
  min?: number;
  max?: number;
  addLabel?: string;
  inputMode?: "text" | "tel" | "email" | "url";
  maxLength?: number;
  rows?: number;
  accept?: string[];
  maxBytes?: number;
  transform?: "lines";
  questions?: Question[];
}

export interface Step {
  id: string;
  title: string;
  intro?: string;
  questions: Question[];
}

export interface QuestionSet {
  schemaVersion: 1;
  id: string;
  version: number;
  title: string;
  locale: string;
  updatedAt: string;
  steps: Step[];
}

/**
 * Sessiestatus zoals opgeslagen in `.concept.json` (zie
 * `docs/Datamodel CV-maker.md` §4).
 */
export interface Concept {
  schemaVersion: 1;
  questions: { id: string; version: number };
  answers: Record<string, unknown>;
  ui: { lastStepId: string };
  meta: {
    createdAt: string;
    updatedAt: string;
    appVersion: string;
  };
}

export const SKILL_OPTIONS = [
  "Projectmanagement",
  "Python",
  "TypeScript",
  "SQL",
  "Datavisualisatie",
  "Agile / Scrum",
  "Communicatie",
  "Leiderschap",
];

export const LANGUAGE_LEVELS = [
  "Basis",
  "Redelijk",
  "Goed",
  "Zeer goed",
  "Moedertaal",
];

export function defaultQuestions(): QuestionSet {
  return {
    schemaVersion: 1,
    id: "nl-standaard",
    version: 1,
    title: "CV-maker standaardvragen",
    locale: "nl-NL",
    updatedAt: new Date().toISOString(),
    steps: [
      {
        id: "contact",
        title: "Contactgegevens",
        intro: "Je naam en hoe de werkgever je kan bereiken.",
        questions: [
          {
            qid: "basics.name",
            type: "text",
            label: "Wat is je volledige naam?",
            placeholder: "Jouw antwoord",
            required: true,
            map: "basics.name",
          },
          {
            qid: "basics.label",
            type: "text",
            label: "Wat is je functietitel?",
            placeholder: "Bijv. Marketingmanager",
            map: "basics.label",
          },
          {
            qid: "basics.phone",
            type: "text",
            label: "Telefoonnummer",
            placeholder: "Jouw antwoord",
            inputMode: "tel",
            map: "basics.phone",
          },
          {
            qid: "basics.email",
            type: "text",
            label: "E-mailadres",
            placeholder: "Jouw antwoord",
            inputMode: "email",
            map: "basics.email",
          },
          {
            qid: "basics.location.city",
            type: "text",
            label: "Woonplaats",
            placeholder: "Jouw antwoord",
            map: "basics.location.city",
          },
          {
            qid: "basics.location.countryCode",
            type: "text",
            label: "Landcode (optioneel)",
            help: "Bijvoorbeeld NL of BE.",
            placeholder: "NL",
            map: "basics.location.countryCode",
          },
          {
            qid: "basics.photo",
            type: "photo",
            label: "Foto (optioneel)",
            help: "Een vierkante foto wordt automatisch rond bijgesneden.",
            map: "basics.image",
            accept: ["image/jpeg", "image/png"],
            maxBytes: 5_000_000,
          },
        ],
      },
      {
        id: "profiel",
        title: "Profiel",
        intro: "Een korte samenvatting van wie je bent en wat je zoekt.",
        questions: [
          {
            qid: "basics.summary",
            type: "textarea",
            label: "Vertel kort iets over jezelf",
            placeholder: "Jouw antwoord",
            map: "basics.summary",
          },
        ],
      },
      {
        id: "werk",
        title: "Werkervaring",
        intro: "Voeg je functies toe, van nieuw naar oud.",
        questions: [
          {
            qid: "work",
            type: "group",
            label: "Werkervaring",
            repeatable: true,
            min: 0,
            max: 8,
            addLabel: "Werkervaring toevoegen",
            map: "work",
            questions: [
              {
                qid: "position",
                type: "text",
                label: "Functietitel",
                map: "position",
              },
              { qid: "name", type: "text", label: "Werkgever", map: "name" },
              {
                qid: "period",
                type: "period",
                label: "Periode",
                map: "period",
              },
              {
                qid: "highlights",
                type: "textarea",
                label: "Wat deed je daar?",
                help: "Eén regel per punt.",
                map: "highlights",
                transform: "lines",
              },
            ],
          },
        ],
      },
      {
        id: "opleiding",
        title: "Opleiding",
        intro: "Je hoogst afgeronde opleidingen.",
        questions: [
          {
            qid: "education",
            type: "group",
            label: "Opleiding",
            repeatable: true,
            min: 0,
            max: 6,
            addLabel: "Opleiding toevoegen",
            map: "education",
            questions: [
              {
                qid: "institution",
                type: "text",
                label: "Instelling",
                map: "institution",
              },
              {
                qid: "studyType",
                type: "text",
                label: "Soort opleiding",
                map: "studyType",
              },
              { qid: "area", type: "text", label: "Richting", map: "area" },
              {
                qid: "period",
                type: "period",
                label: "Periode",
                map: "period",
              },
              {
                qid: "score",
                type: "text",
                label: "Cijfer of beoordeling",
                map: "score",
              },
            ],
          },
        ],
      },
      {
        id: "vaardigheden",
        title: "Vaardigheden en talen",
        intro: "Wat kun je goed, en welke talen spreek je?",
        questions: [
          {
            qid: "skills",
            type: "picklist",
            label: "Vaardigheden",
            help: "Kies wat past. Je mag ook een eigen vaardigheid toevoegen.",
            map: "skills",
            options: SKILL_OPTIONS,
            allowCustom: true,
          },
          {
            qid: "languages",
            type: "group",
            label: "Talen",
            repeatable: true,
            min: 0,
            max: 6,
            addLabel: "Taal toevoegen",
            map: "languages",
            questions: [
              { qid: "language", type: "text", label: "Taal", map: "language" },
              {
                qid: "level",
                type: "rating",
                label: "Niveau",
                map: "fluency",
                options: LANGUAGE_LEVELS,
              },
            ],
          },
        ],
      },
      {
        id: "certificaten",
        title: "Certificaten",
        intro: "Certificaten en cursussen die je hebt afgerond.",
        questions: [
          {
            qid: "certificates",
            type: "group",
            label: "Certificaten",
            repeatable: true,
            min: 0,
            max: 6,
            addLabel: "Certificaat toevoegen",
            map: "certificates",
            questions: [
              {
                qid: "name",
                type: "text",
                label: "Naam certificaat",
                map: "name",
              },
              { qid: "issuer", type: "text", label: "Uitgever", map: "issuer" },
              { qid: "date", type: "text", label: "Datum", map: "date" },
            ],
          },
        ],
      },
      {
        id: "afronden",
        title: "Afronden",
        intro: "Controleer je gegevens en maak de PDF.",
        questions: [],
      },
    ],
  };
}
