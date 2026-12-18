import { useStrings } from "./locale-context.ts";
import type { BrowseOnlyNoticeProps } from "../types/ui/tabs.ts";
import { TextButton } from "./primitives/text-button.tsx";
import { useTabTakeover } from "./use-tab-takeover.ts";
import { CardHelp } from "./primitives/card-help.tsx";
import { FieldError } from "./primitives/field-error.tsx";
import { Actions } from "./primitives/actions.tsx";

export function BrowseOnlyNotice({ onTakeOver }: BrowseOnlyNoticeProps) {
  const strings = useStrings();
  const takeover = useTabTakeover(onTakeOver);
  return (
    <>
      <CardHelp>{strings.tabs.browseNotice}</CardHelp>
      <Actions>
        <TextButton
          label={takeover.busy
            ? strings.tabs.busyLabel
            : strings.tabs.takeoverShortLabel}
          disabled={takeover.busy}
          onClick={() => void takeover.attemptTakeover()}
        />
      </Actions>
      {takeover.failed
        ? (
          <FieldError>
            {strings.tabs.takeoverFailed}
          </FieldError>
        )
        : null}
    </>
  );
}
