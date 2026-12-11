import { BROWSER_TAB_COPY } from "../constants/browser-tabs.ts";
import type { TabConflictScreenProps } from "../types/ui/tabs.ts";
import { CvText } from "./cv-text.tsx";
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
import { useTabTakeover } from "./use-tab-takeover.ts";
import { useDocumentTitle } from "./use-document-title.ts";
import { FieldError } from "./primitives/field-error.tsx";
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
  const takeover = useTabTakeover(onTakeOver);
  useDocumentTitle(BROWSER_TAB_COPY.conflictTitle);

  return (
    <NarrowScreen>
      <ScreenHeader>
        <div>
          <ScreenTitle>
            <CvText text={BROWSER_TAB_COPY.conflictTitle} />
          </ScreenTitle>
          <ScreenSubtitle>
            <CvText text={BROWSER_TAB_COPY.conflictBody} />
          </ScreenSubtitle>
        </div>
      </ScreenHeader>
      <Card>
        <Actions>
          <FilledButton
            label={takeover.busy
              ? BROWSER_TAB_COPY.busyLabel
              : BROWSER_TAB_COPY.takeoverLabel}
            disabled={takeover.busy}
            onClick={() => void takeover.attemptTakeover()}
          />
          <TextButton
            label={BROWSER_TAB_COPY.browseLabel}
            disabled={takeover.busy}
            onClick={onBrowseOnly}
          />
        </Actions>
        {takeover.failed
          ? (
            <FieldError>
              {BROWSER_TAB_COPY.takeoverFailed}
            </FieldError>
          )
          : null}
      </Card>
    </NarrowScreen>
  );
}
