export const BROWSER_TAB_STATUS = {
  idle: "idle",
  writer: "writer",
  conflict: "conflict",
  browseOnly: "browseOnly",
  handingOver: "handingOver",
  takenOver: "takenOver",
  unsupported: "unsupported",
} as const;

export const BROWSER_TAB_WRITING_STATUSES = [
  BROWSER_TAB_STATUS.writer,
  BROWSER_TAB_STATUS.handingOver,
] as const;

export const BROWSER_TAB_READ_ONLY_STATUSES = [
  BROWSER_TAB_STATUS.handingOver,
  BROWSER_TAB_STATUS.takenOver,
] as const;

export const BROWSER_TAB_MESSAGE = {
  takeover: "takeover",
  released: "released",
} as const;

export const BROWSER_TAB_CHANNEL_NAME = "cv-maker-active-session";
export const BROWSER_TAB_LOCK_NAME = "cv-maker-active-session";
export const BROWSER_TAB_TAKEOVER_ATTEMPTS = 15;
export const BROWSER_TAB_TAKEOVER_DELAY_MS = 100;

export const BROWSER_TAB_COPY = {
  conflictTitle: "Deze CV is al geopend",
  conflictBody:
    "Een ander tabblad bewerkt nu een CV. Neem het over of bekijk alleen de opgeslagen concepten.",
  takeoverLabel: "Dit tabblad gebruiken",
  takeoverShortLabel: "Toch overnemen",
  browseLabel: "Alleen concepten bekijken",
  busyLabel: "Overnemen…",
  takeoverFailed:
    "Overnemen is niet gelukt. Sluit het andere tabblad of probeer het opnieuw.",
  browseNotice:
    "Dit tabblad kan alleen meekijken. Zolang het andere tabblad open is, kun je hier niets wijzigen of verwijderen.",
  takenOverTitle: "Een ander tabblad is nu actief",
  takenOverBody:
    "Je kunt in dit tabblad nu alleen meekijken. Download eerst de pdf als je die nog nodig hebt.",
  downloadLabel: "Pdf downloaden",
  exitLabel: "Naar het beginscherm",
  unsupported:
    "Deze browser kan niet veilig met meerdere tabbladen werken. Bewerken is daarom niet mogelijk.",
} as const;
