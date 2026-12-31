import { CHECK_CIRCLE_ICON_PATH } from "../constants/icons.ts";
import { ARIA_ROLE } from "../constants/ui.ts";
import { isPresent } from "../guards.ts";
import type {
  ExportErrorNoticeProps,
  ExportFeedbackProps,
  ExportSavedBannerProps,
  ExportStatusProps,
  FinishCheckHintProps,
  PdfExportRun,
} from "../types/ui/export.ts";
import { CvText } from "./cv-text.tsx";
import { Icon } from "./primitives/icon.tsx";
import { CardHelp } from "./primitives/card-help.tsx";
import { useStrings } from "./locale-context.ts";

function FinishCheckHint({ visible }: FinishCheckHintProps) {
  const strings = useStrings();
  if (!visible) return null;
  return <CardHelp>{strings.finish.checkBeforeFinishHint}</CardHelp>;
}

function ExportSavedBanner({ status }: ExportSavedBannerProps) {
  return (
    <div class="export-feedback__saved" role={ARIA_ROLE.status}>
      <Icon
        path={CHECK_CIRCLE_ICON_PATH}
        size={16}
        className="export-feedback__saved-icon"
      />
      <div class="export-feedback__saved-body">
        <p>
          <CvText text={status} />
        </p>
        <FinishCheckHint visible />
      </div>
    </div>
  );
}

function ExportStatus({ status, succeeded }: ExportStatusProps) {
  if (!isPresent(status)) return null;
  if (succeeded) return <ExportSavedBanner status={status} />;
  return (
    <div class="preview-feedback" role={ARIA_ROLE.status}>
      <p>
        <CvText text={status} />
      </p>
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
