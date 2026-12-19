import { useStrings } from "./locale-context.ts";
import type { BrowseOnlyNoticeProps } from "../types/ui/tabs.ts";
import { TextButton } from "./primitives/text-button.tsx";
import { takeoverButtonLabel, useTabTakeover } from "./use-tab-takeover.ts";
import { TakeoverFailedNotice } from "./tab-taken-over-notice.tsx";
import { CardHelp } from "./primitives/card-help.tsx";
import { Actions } from "./primitives/actions.tsx";

export function BrowseOnlyNotice({ onTakeOver }: BrowseOnlyNoticeProps) {
  const strings = useStrings();
  const takeover = useTabTakeover(onTakeOver);
  return (
    <>
      <CardHelp>{strings.tabs.browseNotice}</CardHelp>
      <Actions>
        <TextButton
          label={takeoverButtonLabel(
            takeover.busy,
            strings.tabs.takeoverShortLabel,
            strings,
          )}
          disabled={takeover.busy}
          onClick={takeover.attemptTakeover}
        />
      </Actions>
      <TakeoverFailedNotice failed={takeover.failed} />
    </>
  );
}
