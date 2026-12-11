import { useState } from "preact/hooks";
import { DONE_COPY } from "../constants/finish.ts";
import { wipeFailedText } from "../constants/start.ts";
import { errorMessage } from "../error-message.ts";
import { isPresent } from "../guards.ts";
import type { DoneScreenProps } from "../types/ui/start.ts";
import { PdfOpenButton } from "./pdf-open-button.tsx";
import { FilledButton } from "./primitives/text-button.tsx";
import { useDocumentTitle } from "./use-document-title.ts";
import { FieldError } from "./primitives/field-error.tsx";
import { Actions } from "./primitives/actions.tsx";
import { ScreenTitle } from "./primitives/screen-title.tsx";
import {
  NarrowScreen,
  ScreenHeader,
  ScreenSubtitle,
} from "./primitives/screen.tsx";
import { Card, CardTitle } from "./primitives/card.tsx";

export function DoneScreen({ onNew, onOpenPdf }: DoneScreenProps) {
  const [error, setError] = useState<string | null>(null);
  useDocumentTitle(DONE_COPY.title);

  const startNew = async () => {
    setError(null);
    try {
      await onNew();
    } catch (cause) {
      setError(wipeFailedText(errorMessage(cause)));
    }
  };
  return (
    <NarrowScreen>
      <ScreenHeader>
        <div>
          <ScreenTitle preventScroll={false}>{DONE_COPY.title}</ScreenTitle>
          <ScreenSubtitle>{DONE_COPY.subtitle}</ScreenSubtitle>
        </div>
      </ScreenHeader>
      <Card>
        <CardTitle>{DONE_COPY.cardTitle}</CardTitle>
        <p>{DONE_COPY.fileNote}</p>
        <Actions>
          <FilledButton
            label={DONE_COPY.newLabel}
            onClick={() => void startNew()}
          />
          <PdfOpenButton label={DONE_COPY.openLabel} onOpenPdf={onOpenPdf} />
        </Actions>
        {isPresent(error) ? <FieldError>{error}</FieldError> : null}
      </Card>
    </NarrowScreen>
  );
}
