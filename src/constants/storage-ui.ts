import { CANCEL_LABEL } from "./ui.ts";
import { PERSISTENCE_KIND } from "./browser-storage.ts";
import type { PersistenceKind } from "../types/browser-storage.ts";

export const STORAGE_BUSY_LABELS: Partial<Record<PersistenceKind, string>> = {
  [PERSISTENCE_KIND.saving]: "Bewaren…",
  [PERSISTENCE_KIND.clearing]: "Verwijderen…",
};

export const STORAGE_CONTROL_COPY = {
  stateTemporary: "Alleen in dit venster",
  stateRemembered: "Bewaard op dit apparaat",
  rememberLabel: "Bewaar op dit apparaat",
  temporaryLabel: "Niet meer bewaren",
  withdrawTitle: "Niet meer bewaren?",
  withdrawMessage:
    "De opgeslagen kopie wordt van dit apparaat verwijderd. Het concept in dit venster blijft bestaan.",
  withdrawConfirmLabel: "Ja, verwijderen",
  withdrawCancelLabel: CANCEL_LABEL,
} as const;
