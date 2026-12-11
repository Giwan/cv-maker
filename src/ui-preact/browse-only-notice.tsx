import { BROWSER_TAB_COPY } from "../constants/browser-tabs.ts";
import type { BrowseOnlyNoticeProps } from "../types/ui/tabs.ts";
import { TextButton } from "./primitives/text-button.tsx";
import { useTabTakeover } from "./use-tab-takeover.ts";
import { CardHelp } from "./primitives/card-help.tsx";
import { FieldError } from "./primitives/field-error.tsx";
import { Actions } from "./primitives/actions.tsx";

export function BrowseOnlyNotice({ onTakeOver }: BrowseOnlyNoticeProps) {
  const takeover = useTabTakeover(onTakeOver);
  return (
    <>
      <CardHelp>{BROWSER_TAB_COPY.browseNotice}</CardHelp>
      <Actions>
        <TextButton
          label={takeover.busy
            ? BROWSER_TAB_COPY.busyLabel
            : BROWSER_TAB_COPY.takeoverShortLabel}
          disabled={takeover.busy}
          onClick={() => void takeover.attemptTakeover()}
        />
      </Actions>
      {takeover.failed
        ? (
          <FieldError>
            {BROWSER_TAB_COPY.takeoverFailed}
          </FieldError>
        )
        : null}
    </>
  );
}
