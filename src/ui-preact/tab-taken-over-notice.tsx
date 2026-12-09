import { BROWSER_TAB_COPY } from "../constants/browser-tabs.ts";
import { isPresent } from "../guards.ts";
import type { TabTakenOverNoticeProps } from "../types/ui/tabs.ts";
import { CvText } from "./cv-text.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { usePdfExport } from "./use-pdf-export.ts";

export function TabTakenOverNotice(
  { concept, exportServices, onExit }: TabTakenOverNoticeProps,
) {
  const exportRun = usePdfExport(concept, exportServices);
  const canExport = isPresent(concept) && isPresent(exportServices);
  return (
    <aside class="tab-takeover" aria-live="assertive">
      <div>
        <h2 class="card-title">{BROWSER_TAB_COPY.takenOverTitle}</h2>
        <p class="card-help">{BROWSER_TAB_COPY.takenOverBody}</p>
        {isPresent(exportRun.error)
          ? (
            <p class="field-error" role="alert">
              <CvText text={exportRun.error} />
            </p>
          )
          : null}
        {isPresent(exportRun.status)
          ? (
            <p class="card-help">
              <CvText text={exportRun.status} />
            </p>
          )
          : null}
      </div>
      <div class="actions">
        {canExport
          ? (
            <TextButton
              className="filled-button"
              label={BROWSER_TAB_COPY.downloadLabel}
              disabled={exportRun.busy}
              onClick={() => void exportRun.startExport()}
            />
          )
          : null}
        <TextButton
          label={BROWSER_TAB_COPY.exitLabel}
          onClick={() => void onExit()}
        />
      </div>
    </aside>
  );
}
