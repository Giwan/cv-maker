import { ARIA_ROLE } from "../constants/ui.ts";
import { isPresent } from "../guards.ts";
import type {
  ExportErrorNoticeProps,
  ExportFeedbackProps,
  ExportStatusProps,
  FinishCheckHintProps,
  PdfExportRun,
} from "../types/ui/export.ts";
import { CvText } from "./cv-text.tsx";
import { CardHelp } from "./primitives/card-help.tsx";
import { useStrings } from "./locale-context.ts";

function FinishCheckHint({ visible }: FinishCheckHintProps) {
  const strings = useStrings();
  if (!visible) return null;
  return <CardHelp>{strings.finish.checkBeforeFinishHint}</CardHelp>;
}

function ExportStatus({ status, succeeded }: ExportStatusProps) {
  if (!isPresent(status)) return null;
  return (
    <div class="preview-feedback" role={ARIA_ROLE.status}>
      <p>
        <CvText text={status} />
      </p>
      <FinishCheckHint visible={succeeded} />
    </div>
  );
}

function ExportErrorNotice({ error }: ExportErrorNoticeProps) {
  if (!isPresent(error)) return null;
  return (
    <p class="preview-feedback field-error" role={ARIA_ROLE.alert}>
      <CvText text={error} />
    </p>
  );
}

function hasExportFeedback(exportRun: PdfExportRun): boolean {
  return isPresent(exportRun.status) || isPresent(exportRun.error);
}

export function ExportFeedback({ exportRun }: ExportFeedbackProps) {
  if (!hasExportFeedback(exportRun)) return null;
  return (
    <div class="export-feedback">
      <ExportStatus
        status={exportRun.status}
        succeeded={exportRun.succeeded}
      />
      <ExportErrorNotice error={exportRun.error} />
    </div>
  );
}
