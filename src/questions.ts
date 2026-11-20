/**
 * De standaardset vragen. De modellen staan in `src/types/questions.ts` en het
 * contract in `docs/Datamodel CV-maker.md`.
 */

import type { QuestionSet } from "./types/questions.ts";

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
            qid: "basics.photo",
            type: "photo",
            label: "Foto (optioneel)",
            help: "Een vierkante foto wordt automatisch rond bijgesneden.",
            map: "basics.image",
            accept: ["image/jpeg", "image/png"],
            maxBytes: 5_000_000,
          },
          {
            qid: "basics.driversLicense",
            type: "radio",
            label: "Heb je een rijbewijs?",
            map: "basics.custom.driversLicense",
            options: ["Ja", "Nee"],
          },
          {
            qid: "basics.driversLicenseDetails",
            type: "text",
            label: "Welk rijbewijs en uit welk land?",
            placeholder: "Bijv. B — Nederland",
            help:
              "Vermeld de categorie en het land. Laat leeg als je geen rijbewijs hebt.",
            map: "basics.custom.driversLicenseDetails",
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
                label: "Opleiding",
                map: "studyType",
              },
              {
                qid: "diploma",
                type: "radio",
                label: "Diploma behaald?",
                map: "custom.diploma",
                options: ["Ja", "Nee"],
              },
              {
                qid: "year",
                type: "year",
                label: "Afstudeerjaar",
                placeholder: "JJJJ",
                help: "Vul een jaartal van vier cijfers in.",
                map: "endDate",
                min: 1950,
                max: new Date().getFullYear() + 6,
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
            type: "textarea",
            label: "Vaardigheden",
            help:
              "Eén vaardigheid per regel. Bijvoorbeeld: Projectmanagement, Python.",
            placeholder: "Bijv. Projectmanagement\nPython\nCommunicatie",
            map: "skills",
            transform: "skills",
            rows: 4,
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
            columns: 3,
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
              { qid: "date", type: "year", label: "Jaar", map: "date" },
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
