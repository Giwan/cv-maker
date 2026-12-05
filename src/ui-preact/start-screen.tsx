import { useEffect, useRef, useState } from "preact/hooks";
import { APP_EYEBROW } from "../constants/fields.ts";
import {
  START_COPY,
  storedSummaryText,
  wipeFailedText,
} from "../constants/start.ts";
import { isError, isPresent } from "../guards.ts";
import type { StartScreenProps } from "../types/ui/start.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { PdfOpenButton } from "./pdf-open-button.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { useDocumentTitle } from "./use-document-title.ts";

function errorMessage(cause: unknown): string {
  return isError(cause) ? cause.message : String(cause);
}

function ScreenHeader() {
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  useDocumentTitle();
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);
  return (
    <header class="app-header">
      <div>
        <p class="eyebrow">{APP_EYEBROW}</p>
        <h1 ref={titleRef} class="screen-title" tabindex={-1}>
          {START_COPY.title}
        </h1>
        <p class="screen-subtitle">{START_COPY.subtitle}</p>
      </div>
    </header>
  );
}

export function StartScreen(
  { storedConcept, onNew, onResume, onOpenPdf }: StartScreenProps,
) {
  const [error, setError] = useState<string | null>(null);
  const [confirmingWipe, setConfirmingWipe] = useState(false);
  const [confirmingNew, setConfirmingNew] = useState(false);

  const startNew = async () => {
    setError(null);
    try {
      await onNew();
    } catch (cause) {
      setError(wipeFailedText(errorMessage(cause)));
    }
  };

  const requestNew = () => {
    if (isPresent(storedConcept)) {
      setConfirmingNew(true);
      return;
    }
    void startNew();
  };

  return (
    <div class="narrow">
      <ScreenHeader />
      <div class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">{START_COPY.openCardTitle}</h2>
            <p class="card-help">{START_COPY.openCardIntro}</p>
          </div>
        </div>
        <div class="actions">
          <TextButton
            className="filled-button"
            label={START_COPY.newLabel}
            onClick={requestNew}
          />
          <PdfOpenButton label={START_COPY.openLabel} onOpenPdf={onOpenPdf} />
        </div>
      </div>
      {isPresent(storedConcept)
        ? (
          <div class="card">
            <div class="card-head">
              <div>
                <h2 class="card-title">{START_COPY.resumeTitle}</h2>
                <p class="card-help">{storedSummaryText(storedConcept)}</p>
              </div>
            </div>
            <div class="actions">
              <TextButton
                className="filled-button"
                label={START_COPY.resumeLabel}
                onClick={() => onResume()}
              />
              <TextButton
                label={START_COPY.wipeLabel}
                onClick={() => setConfirmingWipe(true)}
              />
            </div>
          </div>
        )
        : null}
      {isPresent(error)
        ? <p class="field-error" role="alert">{error}</p>
        : null}
      {confirmingWipe
        ? (
          <ConfirmDialog
            title={START_COPY.wipeConfirmTitle}
            message={START_COPY.wipeConfirmMessage}
            confirmLabel={START_COPY.wipeConfirmLabel}
            cancelLabel={START_COPY.wipeCancelLabel}
            onConfirm={() => {
              setConfirmingWipe(false);
              void startNew();
            }}
            onCancel={() => setConfirmingWipe(false)}
          />
        )
        : null}
      {confirmingNew
        ? (
          <ConfirmDialog
            title={START_COPY.newConfirmTitle}
            message={START_COPY.wipeConfirmMessage}
            confirmLabel={START_COPY.newConfirmLabel}
            cancelLabel={START_COPY.wipeCancelLabel}
            onConfirm={() => {
              setConfirmingNew(false);
              void startNew();
            }}
            onCancel={() => setConfirmingNew(false)}
          />
        )
        : null}
    </div>
  );
}
