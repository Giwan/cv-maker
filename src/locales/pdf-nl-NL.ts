import type { PdfStrings } from "../types/locale.ts";

export const PDF_NL_NL: PdfStrings = {
  sections: {
    profile: "Profiel",
    contact: "Contact",
    work: "Werkervaring",
    education: "Opleiding",
    skills: "Vaardigheden",
    languages: "Talen",
    certificates: "Certificaten",
  },
  present: "heden",
  driversLicense: "Rijbewijs",
  driversLicenseDetails: (details) => `Rijbewijs: ${details}`,
  grade: (score) => `Cijfer: ${score}`,
  noDiploma: "Geen diploma",
  attachmentDescription:
    "CV-Maker-gegevens om dit curriculum vitae opnieuw te bewerken",
};
