import { APP_EYEBROW } from "../constants/fields.ts";
import { DONE_COPY } from "../constants/finish.ts";
import type { DoneScreenProps } from "../types/ui/start.ts";
import { PdfOpenButton } from "./pdf-open-button.tsx";
import { TextButton } from "./primitives/text-button.tsx";

export function DoneScreen({ onNew, onOpenPdf }: DoneScreenProps) {
  return (
    <div class="narrow">
      <header class="app-header">
        <div>
          <p class="eyebrow">{APP_EYEBROW}</p>
          <h1 class="screen-title" tabindex={-1}>{DONE_COPY.title}</h1>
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
