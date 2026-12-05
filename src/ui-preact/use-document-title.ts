import { useEffect } from "preact/hooks";
import { APP_NAME } from "../constants/app.ts";
import { isPresent } from "../guards.ts";

function fullTitle(screenTitle: string | undefined): string {
  return isPresent(screenTitle) ? `${screenTitle} — ${APP_NAME}` : APP_NAME;
}

export function useDocumentTitle(screenTitle?: string): void {
  useEffect(() => {
    document.title = fullTitle(screenTitle);
  }, [screenTitle]);
}
