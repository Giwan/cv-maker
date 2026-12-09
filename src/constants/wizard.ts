export const STEP_DRAWER_ID = "step-drawer";

export const WIZARD_COPY = {
  stepsLabel: "Stappen",
  drawerLabel: "Stappenmenu",
  drawerCloseLabel: "Stappenmenu sluiten",
  progressLabel: "Voortgang",
  previousLabel: "Vorige",
  nextLabel: "Volgende",
  previewLabel: "Naar de preview",
  requiredStepNotice: "Nog niet alle verplichte velden zijn ingevuld.",
  requiredFieldNotice: "Dit veld is verplicht.",
  saveFailedNotice: "Opslaan mislukt.",
  backToStartLabel: "Opnieuw",
  backToStartConfirmTitle: "Opnieuw beginnen?",
  backToStartConfirmMessage: "Je gegevens worden niet bewaard.",
  backToStartSaveHint:
    "Sla je CV op als pdf — die kun je later weer openen en verder bewerken.",
  backToStartSaveLabel: "Opslaan",
  backToStartDiscardLabel: "Niet opslaan",
  backToStartConfirmLabel: "Ja, opnieuw beginnen",
  backToStartCancelLabel: "Annuleren",
  missingSummaryIntro: "Deze verplichte velden zijn nog niet ingevuld:",
  pdfOpenedNotice: "CV geopend — je antwoorden zijn ingevuld.",
  questionSetUpdatedNotice:
    "De vragenlijst is bijgewerkt. Antwoorden met dezelfde vraagcode blijven behouden.",
  importConflictTitle: "Andere vragenlijst gevonden",
  importConflictContinueLabel: "Toch openen",
  importConflictCancelLabel: "Annuleren",
} as const;

export function stepCountText(stepIndex: number, totalSteps: number): string {
  return `Stap ${stepIndex + 1} van ${totalSteps}`;
}

export function nextStepText(nextTitle: string): string {
  return `${WIZARD_COPY.nextLabel}: ${nextTitle}`;
}

export function backToStartMessage(withSave: boolean): string {
  if (!withSave) return WIZARD_COPY.backToStartConfirmMessage;
  return `${WIZARD_COPY.backToStartConfirmMessage} ${WIZARD_COPY.backToStartSaveHint}`;
}

export function importConflictMessage(
  usedId: string,
  currentId: string,
): string {
  return `Deze pdf is gemaakt met vragenlijst "${usedId}". Deze versie van CV-Maker gebruikt "${currentId}". Antwoorden met dezelfde vraagcode worden ingevuld. Antwoorden zonder passende vraag blijven in het concept behouden, maar zijn niet zichtbaar.`;
}
