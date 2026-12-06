import { BROWSER_TAB_COPY } from "../constants/browser-tabs.ts";
import type { BrowseOnlyNoticeProps } from "../types/ui/tabs.ts";
import { TextButton } from "./primitives/text-button.tsx";
import { useTabTakeover } from "./use-tab-takeover.ts";

export function BrowseOnlyNotice({ onTakeOver }: BrowseOnlyNoticeProps) {
  const takeover = useTabTakeover(onTakeOver);
  return (
    <>
      <p class="card-help">{BROWSER_TAB_COPY.browseNotice}</p>
      <div class="actions">
        <TextButton
          label={takeover.busy
            ? BROWSER_TAB_COPY.busyLabel
            : BROWSER_TAB_COPY.takeoverShortLabel}
          disabled={takeover.busy}
          onClick={() => void takeover.attemptTakeover()}
        />
      </div>
      {takeover.failed
        ? (
          <p class="field-error" role="alert">
            {BROWSER_TAB_COPY.takeoverFailed}
          </p>
        )
        : null}
    </>
  );
}
