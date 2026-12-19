import { isPresent } from "../guards.ts";
import { isReadOnlyBrowserTabStatus } from "../application/browser-tab-predicates.ts";
import { canExportConcept } from "./export-freshness.ts";
import { useStrings } from "./locale-context.ts";
import type {
  TabTakenOverNoticeProps,
  TakeoverExportButtonProps,
  TakeoverExportErrorProps,
  TakeoverExportStatusProps,
  TakeoverFailedNoticeProps,
} from "../types/ui/tabs.ts";
import { CvText } from "./cv-text.tsx";
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
import { usePdfExport } from "./use-pdf-export.ts";
import { CardHelp } from "./primitives/card-help.tsx";
import { FieldError } from "./primitives/field-error.tsx";
import { Actions } from "./primitives/actions.tsx";
import { CardTitle } from "./primitives/card.tsx";

export function TakeoverFailedNotice({ failed }: TakeoverFailedNoticeProps) {
  const strings = useStrings();
  if (!failed) return null;
  return <FieldError>{strings.tabs.takeoverFailed}</FieldError>;
}

function TakeoverExportError({ error }: TakeoverExportErrorProps) {
  if (!isPresent(error)) return null;
  return (
    <FieldError>
      <CvText text={error} />
    </FieldError>
  );
}

function TakeoverExportStatus({ status }: TakeoverExportStatusProps) {
  if (!isPresent(status)) return null;
  return (
    <CardHelp>
      <CvText text={status} />
    </CardHelp>
  );
}

function TakeoverExportButton(
  { available, busy, onExport }: TakeoverExportButtonProps,
) {
  const strings = useStrings();
  if (!available) return null;
  return (
    <FilledButton
      label={strings.tabs.downloadLabel}
      disabled={busy}
      onClick={onExport}
    />
  );
}

export function TabTakenOverNotice(
  { status, concept, exportServices, onExit }: TabTakenOverNoticeProps,
) {
  const strings = useStrings();
  const exportRun = usePdfExport(concept, exportServices);
  if (!isReadOnlyBrowserTabStatus(status)) return null;
  const canExport = canExportConcept(concept, exportServices);
  return (
    <aside class="tab-takeover" aria-live="assertive">
      <div>
        <CardTitle>{strings.tabs.takenOverTitle}</CardTitle>
        <CardHelp>{strings.tabs.takenOverBody}</CardHelp>
        <TakeoverExportError error={exportRun.error} />
        <TakeoverExportStatus status={exportRun.status} />
      </div>
      <Actions>
        <TakeoverExportButton
          available={canExport}
          busy={exportRun.busy}
          onExport={exportRun.startExport}
        />
        <TextButton
          label={strings.tabs.exitLabel}
          onClick={onExit}
        />
      </Actions>
    </aside>
  );
}
