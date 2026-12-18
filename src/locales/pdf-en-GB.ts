import type { PdfStrings } from "../types/locale.ts";

export const PDF_EN_GB: PdfStrings = {
  sections: {
    profile: "Profile",
    contact: "Contact",
    work: "Work experience",
    education: "Education",
    skills: "Skills",
    languages: "Languages",
    certificates: "Certificates",
  },
  present: "present",
  driversLicense: "Driving licence",
  driversLicenseDetails: (details) => `Driving licence: ${details}`,
  grade: (score) => `Grade: ${score}`,
  noDiploma: "No diploma",
  attachmentDescription: "CV-Maker data to edit this curriculum vitae again",
};
