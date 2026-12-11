import { BROWSER_TAB_COPY } from "../constants/browser-tabs.ts";
import { isPresent } from "../guards.ts";
import type { TabTakenOverNoticeProps } from "../types/ui/tabs.ts";
import { CvText } from "./cv-text.tsx";
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
import { usePdfExport } from "./use-pdf-export.ts";
import { CardHelp } from "./primitives/card-help.tsx";
import { FieldError } from "./primitives/field-error.tsx";
import { Actions } from "./primitives/actions.tsx";
import { CardTitle } from "./primitives/card.tsx";

export function TabTakenOverNotice(
  { concept, exportServices, onExit }: TabTakenOverNoticeProps,
) {
  const exportRun = usePdfExport(concept, exportServices);
  const canExport = isPresent(concept) && isPresent(exportServices);
  return (
    <aside class="tab-takeover" aria-live="assertive">
      <div>
        <CardTitle>{BROWSER_TAB_COPY.takenOverTitle}</CardTitle>
        <CardHelp>{BROWSER_TAB_COPY.takenOverBody}</CardHelp>
        {isPresent(exportRun.error)
          ? (
            <FieldError>
              <CvText text={exportRun.error} />
            </FieldError>
          )
          : null}
        {isPresent(exportRun.status)
          ? (
            <CardHelp>
              <CvText text={exportRun.status} />
            </CardHelp>
          )
          : null}
      </div>
      <Actions>
        {canExport
          ? (
            <FilledButton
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
      </Actions>
    </aside>
  );
}
