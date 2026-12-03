import { useRef, useState } from "preact/hooks";
import { APP_EYEBROW } from "../constants/fields.ts";
import { MIME_PDF } from "../constants/media.ts";
import { MAX_PDF_BYTES } from "../constants/pdf.ts";
import {
  importFailedText,
  START_COPY,
  storedSummaryText,
  wipeFailedText,
} from "../constants/start.ts";
import { isError, isPresent } from "../guards.ts";
import type { StartScreenProps } from "../types/ui/start.ts";
import { TextButton } from "./primitives/text-button.tsx";

function errorMessage(cause: unknown): string {
  return isError(cause) ? cause.message : String(cause);
}

function ScreenHeader() {
  return (
    <header class="app-header">
      <div>
        <p class="eyebrow">{APP_EYEBROW}</p>
        <h1 class="screen-title" tabindex={-1}>{START_COPY.title}</h1>
        <p class="screen-subtitle">{START_COPY.subtitle}</p>
      </div>
    </header>
  );
}

function PdfInput(
  { inputRef, onBytes }: {
    inputRef: { current: HTMLInputElement | null };
    onBytes: (input: HTMLInputElement) => void;
  },
) {
  return (
    <input
      ref={inputRef}
      type="file"
      accept={MIME_PDF}
      class="visually-hidden"
      tabindex={-1}
      aria-hidden="true"
      onChange={(event) => onBytes(event.currentTarget)}
    />
  );
}

export function StartScreen(
  { storedConcept, onNew, onResume, onOpenPdf }: StartScreenProps,
) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startNew = async () => {
    setError(null);
    try {
      await onNew();
    } catch (cause) {
      setError(wipeFailedText(errorMessage(cause)));
    }
  };

  const openBytes = async (input: HTMLInputElement) => {
    setError(null);
    const file = input.files?.[0];
    if (!isPresent(file)) return;
    if (file.size > MAX_PDF_BYTES) {
      setError(START_COPY.pdfTooLarge);
      return;
    }
    try {
      await onOpenPdf(new Uint8Array(await file.arrayBuffer()));
    } catch (cause) {
      setError(importFailedText(errorMessage(cause)));
    }
  };

  const openPicker = () => {
    const input = inputRef.current;
    if (!isPresent(input)) return;
    input.value = "";
    input.click();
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
            onClick={() => void startNew()}
          />
          <TextButton label={START_COPY.openLabel} onClick={openPicker} />
        </div>
        <PdfInput
          inputRef={inputRef}
          onBytes={(input) => void openBytes(input)}
        />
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
                onClick={() => void startNew()}
              />
            </div>
          </div>
        )
        : null}
      {isPresent(error)
        ? <p class="field-error" role="alert">{error}</p>
        : null}
    </div>
  );
}
