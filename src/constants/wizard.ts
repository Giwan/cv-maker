import { CANCEL_LABEL } from "./ui.ts";
export const STEP_DRAWER_ID = "step-drawer";

export const WIZARD_COPY = {
  stepsLabel: "Stappen",
  drawerLabel: "Stappenmenu",
  drawerCloseLabel: "Stappenmenu sluiten",
  progressLabel: "Voortgang",
  previousLabel: "Vorige",
  nextLabel: "Volgende",
  footerNavLabel: "Stapnavigatie",
  previewLabel: "Naar het voorbeeld",
  requiredStepNotice: "Nog niet alle verplichte velden zijn ingevuld.",
  requiredFieldNotice: "Dit veld is verplicht.",
  saveFailedNotice: "Opslaan mislukt.",
  backToStartLabel: "Opnieuw",
  backToStartConfirmTitle: "Opnieuw beginnen?",
  backToStartConfirmMessage: "Je gegevens worden niet bewaard.",
  backToStartSaveHint:
    "Sla je CV op als PDF. Die kun je later weer openen en verder bewerken.",
  backToStartSaveLabel: "Opslaan",
  backToStartDiscardLabel: "Niet opslaan",
  backToStartConfirmLabel: "Ja, opnieuw beginnen",
  backToStartCancelLabel: CANCEL_LABEL,
  missingSummaryIntro: "Deze verplichte velden zijn nog niet ingevuld:",
  pdfOpenedNotice: "CV geopend. Je antwoorden zijn ingevuld.",
  questionSetUpdatedNotice:
    "De vragen zijn bijgewerkt. Antwoorden die nog passen, blijven bewaard.",
  importConflictTitle: "Deze PDF heeft andere vragen",
  importConflictMessage:
    "Deze PDF is gemaakt met een andere set vragen. Antwoorden die nog passen, worden ingevuld. De rest blijft bewaard, maar je ziet ze niet.",
  importConflictContinueLabel: "Toch openen",
  importConflictCancelLabel: CANCEL_LABEL,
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
