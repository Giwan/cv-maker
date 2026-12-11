import { CANCEL_LABEL } from "./ui.ts";
import { hasContent } from "../guards.ts";
import { APP_NAME } from "./app.ts";
import { APP_LOCALE } from "./locale.ts";
import type { ConceptFile } from "../types/session.ts";

export const START_COPY = {
  title: APP_NAME,
  heading: "Aan de slag met je CV",
  subtitle:
    "Maak een nieuw CV of werk verder aan een bestaand CV dat je eerder als PDF hebt opgeslagen. Alles blijft op je eigen apparaat.",
  localBrowserBadge: "Lokaal in je browser",
  localDeviceBadge: "Op je eigen apparaat",
  launcherLabel: "Kies hoe je wilt beginnen",
  factsLabel: "Wat je kunt verwachten",
  newCardEyebrow: "Nieuw document",
  newCardTitle: "Nieuw CV maken",
  newCardBody:
    "Begin met een leeg formulier. Vul in rustige stappen je persoonsgegevens, profiel, werkervaring, opleiding en vaardigheden in.",
  openCardEyebrow: "Eerder opgeslagen",
  openCardTitle: "Bestaand CV openen",
  openCardBody:
    "Open een CV-Maker PDF vanaf je apparaat om gegevens aan te passen, nieuwe ervaring toe te voegen en opnieuw te exporteren.",
  pdfPickerLabel: "Kies PDF-bestand",
  openCardHint: "Alleen lokaal geopend",
  readMoreLabel: "Lees meer",
  noAccountTitle: "Geen account nodig",
  noAccountBody:
    "Je hoeft niet in te loggen en er wordt niets naar een server gestuurd.",
  saveChoiceTitle: "Bewaren is jouw keuze",
  saveChoiceBody:
    "Gegevens blijven op je eigen apparaat. Een PDF exporteer je zelf wanneer je wilt.",
  pdfPreviewTitle: "Directe A4-PDF",
  pdfPreviewBody:
    "Bekijk tijdens het invullen direct hoe je uiteindelijke PDF eruitziet.",
  resumeTitle: "Concept hervatten?",
  resumeLabel: "Verder gaan",
  wipeLabel: "Wissen en opnieuw beginnen",
  deleteDraftLabel: "Concept verwijderen",
  wipeConfirmTitle: "Concept wissen?",
  wipeConfirmMessage:
    "Het opgeslagen concept wordt van dit apparaat verwijderd. Dit kun je niet ongedaan maken.",
  wipeConfirmLabel: "Ja, wissen",
  wipeCancelLabel: CANCEL_LABEL,
  newConfirmTitle: "Nieuwe CV maken?",
  newConfirmLabel: "Ja, nieuwe CV maken",
  pdfTooLarge: "Dit PDF-bestand is te groot.",
  importFailedPrefix: "CV openen mislukt: ",
  wipeFailedPrefix: "Wissen mislukt: ",
  unknownDate: "onbekend",
} as const;

export function importFailedText(message: string): string {
  return `${START_COPY.importFailedPrefix}${message}`;
}

export function wipeFailedText(message: string): string {
  return `${START_COPY.wipeFailedPrefix}${message}`;
}

export function startBadgeLabel(webRuntime: boolean): string {
  return webRuntime
    ? START_COPY.localBrowserBadge
    : START_COPY.localDeviceBadge;
}

export function startStepsHint(stepCount: number): string {
  return `${stepCount} overzichtelijke stappen`;
}

function updatedText(concept: ConceptFile): string {
  const updatedAt = concept.meta?.updatedAt;
  if (typeof updatedAt !== "string" || !hasContent(updatedAt)) {
    return START_COPY.unknownDate;
  }
  return new Date(updatedAt).toLocaleString(APP_LOCALE);
}

function storedAtText(updated: string): string {
  return `Laatst opgeslagen op ${updated}.`;
}

export function storedSummaryText(concept: ConceptFile): string {
  return storedAtText(updatedText(concept));
}

export function storedDraftSummaryText(updatedAt: string): string {
  return storedAtText(new Date(updatedAt).toLocaleString(APP_LOCALE));
}
