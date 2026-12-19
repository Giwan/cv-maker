import { useStrings } from "./locale-context.ts";
import type { TabConflictScreenProps } from "../types/ui/tabs.ts";
import { CvText } from "./cv-text.tsx";
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
import { takeoverButtonLabel, useTabTakeover } from "./use-tab-takeover.ts";
import { useDocumentTitle } from "./use-document-title.ts";
import { TakeoverFailedNotice } from "./tab-taken-over-notice.tsx";
import { Actions } from "./primitives/actions.tsx";
import { Card } from "./primitives/card.tsx";
import { ScreenTitle } from "./primitives/screen-title.tsx";
import {
  NarrowScreen,
  ScreenHeader,
  ScreenSubtitle,
} from "./primitives/screen.tsx";

export function TabConflictScreen(
  { onTakeOver, onBrowseOnly }: TabConflictScreenProps,
) {
  const strings = useStrings();
  const takeover = useTabTakeover(onTakeOver);
  useDocumentTitle(strings.tabs.conflictTitle);

  return (
    <NarrowScreen>
      <ScreenHeader>
        <div>
          <ScreenTitle>
            <CvText text={strings.tabs.conflictTitle} />
          </ScreenTitle>
          <ScreenSubtitle>
            <CvText text={strings.tabs.conflictBody} />
          </ScreenSubtitle>
        </div>
      </ScreenHeader>
      <Card>
        <Actions>
          <FilledButton
            label={takeoverButtonLabel(
              takeover.busy,
              strings.tabs.takeoverLabel,
              strings,
            )}
            disabled={takeover.busy}
            onClick={takeover.attemptTakeover}
          />
          <TextButton
            label={strings.tabs.browseLabel}
            disabled={takeover.busy}
            onClick={onBrowseOnly}
          />
        </Actions>
        <TakeoverFailedNotice failed={takeover.failed} />
      </Card>
    </NarrowScreen>
  );
}
