import { isPresent } from "../guards.ts";
import { useStrings } from "./locale-context.ts";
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
  const strings = useStrings();
  useDocumentTitle(strings.shutdown.title);

  return (
    <ScreenHeader>
      <div>
        <ScreenTitle>{strings.shutdown.title}</ScreenTitle>
        <ScreenSubtitle>{strings.shutdown.subtitle}</ScreenSubtitle>
      </div>
    </ScreenHeader>
  );
}

export function ShutdownScreen(
  { hasAnswers, error, onClose, onBack }: ShutdownScreenProps,
) {
  const strings = useStrings();
  const help = hasAnswers
    ? strings.shutdown.wipeHelp
    : strings.shutdown.emptyHelp;
  return (
    <NarrowScreen>
      <ShutdownHeader />
      <Card>
        <CardHead>
          <div>
            <CardTitle>{strings.shutdown.cardTitle}</CardTitle>
            <CardHelp>{help}</CardHelp>
          </div>
        </CardHead>
        <Actions stacked>
          <FilledButton
            label={strings.shutdown.wipeLabel}
            onClick={() => onClose(true)}
          />
          <TextButton
            label={strings.shutdown.keepLabel}
            onClick={() => onClose(false)}
          />
          <TextButton
            label={strings.shutdown.backLabel}
            onClick={() => onBack()}
          />
        </Actions>
      </Card>
      {isPresent(error) ? <FieldError>{error}</FieldError> : null}
    </NarrowScreen>
  );
}
