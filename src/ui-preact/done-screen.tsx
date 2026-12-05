import { useEffect, useRef } from "preact/hooks";
import { APP_EYEBROW } from "../constants/fields.ts";
import { DONE_COPY } from "../constants/finish.ts";
import type { DoneScreenProps } from "../types/ui/start.ts";
import { PdfOpenButton } from "./pdf-open-button.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { useDocumentTitle } from "./use-document-title.ts";

export function DoneScreen({ onNew, onOpenPdf }: DoneScreenProps) {
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  useDocumentTitle(DONE_COPY.title);
  useEffect(() => {
    titleRef.current?.focus();
  }, []);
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
            onClick={() => onNew()}
          />
          <PdfOpenButton label={DONE_COPY.openLabel} onOpenPdf={onOpenPdf} />
        </div>
      </div>
    </div>
  );
}
