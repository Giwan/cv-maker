export const CV_SHUTDOWN_GLOBAL = "cvShutdown";

export const SHUTDOWN_COPY = {
  title: "Afsluiten",
  subtitle: "Wat wil je met je gegevens doen?",
  cardTitle: "Gegevens wissen?",
  wipeHelp:
    "Je concept wordt van deze computer verwijderd. Een al opgeslagen PDF blijft staan.",
  emptyHelp: "Er is nog niets ingevuld. Je kunt gewoon sluiten.",
  wipeLabel: "Gegevens wissen en sluiten",
  keepLabel: "Bewaren en sluiten",
  backLabel: "Terug naar de wizard",
  failedPrefix: "Afsluiten mislukt: ",
  confirmQuestion: "Gegevens wissen en afsluiten?",
} as const;

export function shutdownFailedText(message: string): string {
  return `${SHUTDOWN_COPY.failedPrefix}${message}`;
}
