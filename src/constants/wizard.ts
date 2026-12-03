export const WIZARD_COPY = {
  stepsLabel: "Stappen",
  progressLabel: "Voortgang",
  previousLabel: "Vorige",
  nextLabel: "Volgende",
  previewLabel: "Naar de preview",
  requiredStepNotice: "Nog niet alle verplichte velden zijn ingevuld.",
  requiredFieldNotice: "Dit veld is verplicht.",
  saveFailedNotice: "Opslaan mislukt.",
  pendingPreviewNotice:
    "De preview en export zijn nog niet gemigreerd naar de nieuwe opbouw.",
} as const;

export function stepCountText(stepIndex: number, totalSteps: number): string {
  return `Stap ${stepIndex + 1} van ${totalSteps}`;
}
