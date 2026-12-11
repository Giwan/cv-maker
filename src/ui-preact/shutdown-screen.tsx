import { SHUTDOWN_COPY } from "../constants/shutdown.ts";
import { isPresent } from "../guards.ts";
import type { ShutdownScreenProps } from "../types/ui/shutdown.ts";
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
import { useDocumentTitle } from "./use-document-title.ts";
import { CardHelp } from "./primitives/card-help.tsx";
import { FieldError } from "./primitives/field-error.tsx";
import { Actions } from "./primitives/actions.tsx";
import { ScreenTitle } from "./primitives/screen-title.tsx";
import {
  NarrowScreen,
  ScreenHeader,
  ScreenSubtitle,
} from "./primitives/screen.tsx";
import { Card, CardHead, CardTitle } from "./primitives/card.tsx";

function ShutdownHeader() {
  useDocumentTitle(SHUTDOWN_COPY.title);

  return (
    <ScreenHeader>
      <div>
        <ScreenTitle>{SHUTDOWN_COPY.title}</ScreenTitle>
        <ScreenSubtitle>{SHUTDOWN_COPY.subtitle}</ScreenSubtitle>
      </div>
    </ScreenHeader>
  );
}

export function ShutdownScreen(
  { hasAnswers, error, onClose, onBack }: ShutdownScreenProps,
) {
  const help = hasAnswers ? SHUTDOWN_COPY.wipeHelp : SHUTDOWN_COPY.emptyHelp;
  return (
    <NarrowScreen>
      <ShutdownHeader />
      <Card>
        <CardHead>
          <div>
            <CardTitle>{SHUTDOWN_COPY.cardTitle}</CardTitle>
            <CardHelp>{help}</CardHelp>
          </div>
        </CardHead>
        <Actions stacked>
          <FilledButton
            label={SHUTDOWN_COPY.wipeLabel}
            onClick={() => onClose(true)}
          />
          <TextButton
            label={SHUTDOWN_COPY.keepLabel}
            onClick={() => onClose(false)}
          />
          <TextButton
            label={SHUTDOWN_COPY.backLabel}
            onClick={() => onBack()}
          />
        </Actions>
      </Card>
      {isPresent(error) ? <FieldError>{error}</FieldError> : null}
    </NarrowScreen>
  );
}
