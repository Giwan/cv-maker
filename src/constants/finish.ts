import { CANCEL_LABEL } from "./ui.ts";
export const FINISH_COPY = {
  confirmTitle: "Gegevens wissen?",
  confirmMessage:
    "Bij afronden worden je gegevens van deze computer verwijderd. Afronden slaat zelf geen PDF op. Een PDF die je eerder hebt opgeslagen blijft staan. Die kun je later opnieuw openen om verder te bewerken.",
  confirmLabel: "Ja, afronden",
  cancelLabel: CANCEL_LABEL,
  failedPrefix: "Afronden mislukt: ",
  exportRequiredHint:
    "Sla eerst je CV op als PDF. Daarna kun je afronden en je gegevens wissen.",
  exportStaleHint:
    "Je hebt de inhoud na het opslaan aangepast. Sla de PDF opnieuw op voordat je afrondt.",
  checkBeforeFinishHint:
    "Controleer het bestand. Klopt alles? Rond dan af en wis je gegevens.",
  exportCancelledText: "Opslaan geannuleerd. Er is geen bestand opgeslagen.",
} as const;

export const DONE_COPY = {
  title: "Klaar",
  subtitle: "Je gegevens zijn van deze computer verwijderd.",
  cardTitle: "Bestand",
  fileNote:
    "Een PDF die je eerder hebt opgeslagen blijft staan. Die kun je opnieuw openen in de app om verder te bewerken.",
  newLabel: "Nieuwe CV maken",
  openLabel: "Bestaande CV openen",
} as const;

export const BOOT_COPY = {
  title: "Er ging iets mis",
  retryLabel: "Opnieuw proberen",
  loadingText: "Bezig met laden…",
} as const;

export function finishFailedText(message: string): string {
  return `${FINISH_COPY.failedPrefix}${message}`;
}
