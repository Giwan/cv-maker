import { useState } from "preact/hooks";
import { errorText } from "../locales.ts";
import { isPresent } from "../guards.ts";
import { useStrings } from "./locale-context.ts";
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
  const strings = useStrings();
  const [error, setError] = useState<string | null>(null);
  useDocumentTitle(strings.done.title);

  const startNew = async () => {
    setError(null);
    try {
      await onNew();
    } catch (cause) {
      setError(strings.start.wipeFailedText(errorText(cause, strings)));
    }
  };
  return (
    <NarrowScreen>
      <ScreenHeader>
        <div>
          <ScreenTitle preventScroll={false}>{strings.done.title}</ScreenTitle>
          <ScreenSubtitle>{strings.done.subtitle}</ScreenSubtitle>
        </div>
      </ScreenHeader>
      <Card>
        <CardTitle>{strings.done.cardTitle}</CardTitle>
        <p>{strings.done.fileNote}</p>
        <Actions>
          <FilledButton
            label={strings.done.newLabel}
            onClick={() => void startNew()}
          />
          <PdfOpenButton label={strings.done.openLabel} onOpenPdf={onOpenPdf} />
        </Actions>
        {isPresent(error) ? <FieldError>{error}</FieldError> : null}
      </Card>
    </NarrowScreen>
  );
}
