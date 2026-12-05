import { useEffect, useRef, useState } from "preact/hooks";
import { APP_EYEBROW } from "../constants/fields.ts";
import { DONE_COPY } from "../constants/finish.ts";
import { wipeFailedText } from "../constants/start.ts";
import { isError, isPresent } from "../guards.ts";
import type { DoneScreenProps } from "../types/ui/start.ts";
import { PdfOpenButton } from "./pdf-open-button.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { useDocumentTitle } from "./use-document-title.ts";

function errorMessage(cause: unknown): string {
  return isError(cause) ? cause.message : String(cause);
}

export function DoneScreen({ onNew, onOpenPdf }: DoneScreenProps) {
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  useDocumentTitle(DONE_COPY.title);
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const startNew = async () => {
    setError(null);
    try {
      await onNew();
    } catch (cause) {
      setError(wipeFailedText(errorMessage(cause)));
    }
  };
  return (
    <div class="narrow">
      <header class="app-header">
        <div>
          <p class="eyebrow">{APP_EYEBROW}</p>
          <h1 ref={titleRef} class="screen-title" tabindex={-1}>
            {DONE_COPY.title}
          </h1>
          <p class="screen-subtitle">{DONE_COPY.subtitle}</p>
        </div>
      </header>
      <div class="card">
        <h2 class="card-title">{DONE_COPY.cardTitle}</h2>
        <p>{DONE_COPY.fileNote}</p>
        <div class="actions">
          <TextButton
            className="filled-button"
            label={DONE_COPY.newLabel}
            onClick={() => void startNew()}
          />
          <PdfOpenButton label={DONE_COPY.openLabel} onOpenPdf={onOpenPdf} />
        </div>
        {isPresent(error)
          ? <p class="field-error" role="alert">{error}</p>
          : null}
      </div>
    </div>
  );
}
