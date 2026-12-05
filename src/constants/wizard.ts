export const WIZARD_COPY = {
  stepsLabel: "Stappen",
  progressLabel: "Voortgang",
  previousLabel: "Vorige",
  nextLabel: "Volgende",
  previewLabel: "Naar de preview",
  requiredStepNotice: "Nog niet alle verplichte velden zijn ingevuld.",
  requiredFieldNotice: "Dit veld is verplicht.",
  saveFailedNotice: "Opslaan mislukt.",
  backToStartLabel: "Naar het beginscherm",
  backToStartConfirmTitle: "Terug naar het beginscherm?",
  backToStartConfirmMessage:
    "Deze browser bewaart je antwoorden niet. Ga je terug naar het beginscherm, dan ben je alles kwijt wat je hebt ingevuld.",
  backToStartConfirmLabel: "Ja, terug",
  backToStartCancelLabel: "Annuleren",
  missingSummaryIntro: "Deze verplichte velden zijn nog niet ingevuld:",
  pdfOpenedNotice: "Cv geopend — je antwoorden zijn ingevuld.",
} as const;

export function stepCountText(stepIndex: number, totalSteps: number): string {
  return `Stap ${stepIndex + 1} van ${totalSteps}`;
}
