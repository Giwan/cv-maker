import { SERVICE_WORKER_FILE } from "./static-assets.ts";

export const PWA_UPDATE_COPY = {
  title: "Nieuwe versie beschikbaar",
  body:
    "Je huidige werk blijft bewaard. Vernieuw de app wanneer het jou uitkomt.",
  action: "Vernieuwen",
  pendingAction: "Wachten tot opslaan klaar is…",
} as const;

export const PWA_SERVICE_WORKER_FILE = `./${SERVICE_WORKER_FILE}`;
export const PWA_SKIP_WAITING_MESSAGE = "SKIP_WAITING";
export const PWA_INSTALLED_STATE = "installed";
