import { hasContent } from "../guards.ts";
import type { ConceptFile } from "../types/session.ts";

export const START_COPY = {
  title: "CV-Maker",
  subtitle: "Maak een nieuw cv of werk verder aan een bestaand cv.",
  openCardTitle: "Aan de slag",
  openCardIntro:
    "Begin opnieuw of open een cv die je eerder als pdf hebt opgeslagen.",
  newLabel: "Nieuwe cv maken",
  openLabel: "Bestaande cv openen",
  resumeTitle: "Concept hervatten?",
  resumeLabel: "Verder gaan",
  wipeLabel: "Wissen en opnieuw beginnen",
  deleteDraftLabel: "Concept verwijderen",
  wipeConfirmTitle: "Concept wissen?",
  wipeConfirmMessage:
    "Het opgeslagen concept wordt van dit apparaat verwijderd. Dit kun je niet ongedaan maken.",
  wipeConfirmLabel: "Ja, wissen",
  wipeCancelLabel: "Annuleren",
  newConfirmTitle: "Nieuwe cv maken?",
  newConfirmLabel: "Ja, nieuwe cv maken",
  pdfTooLarge: "Dit pdf-bestand is te groot.",
  importFailedPrefix: "Cv openen mislukt: ",
  wipeFailedPrefix: "Wissen mislukt: ",
  unknownDate: "onbekend",
} as const;

export function importFailedText(message: string): string {
  return `${START_COPY.importFailedPrefix}${message}`;
}

export function wipeFailedText(message: string): string {
  return `${START_COPY.wipeFailedPrefix}${message}`;
}

function updatedText(concept: ConceptFile): string {
  const updatedAt = concept.meta?.updatedAt;
  if (typeof updatedAt !== "string" || !hasContent(updatedAt)) {
    return START_COPY.unknownDate;
  }
  return new Date(updatedAt).toLocaleString("nl-NL");
}

export function storedSummaryText(concept: ConceptFile): string {
  return `Laatst opgeslagen op ${updatedText(concept)}.`;
}

export function storedDraftSummaryText(updatedAt: string): string {
  return `Laatst opgeslagen op ${new Date(updatedAt).toLocaleString("nl-NL")}.`;
}
