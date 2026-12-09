import { useEffect, useRef } from "preact/hooks";
import { BROWSER_TAB_COPY } from "../constants/browser-tabs.ts";
import type { TabConflictScreenProps } from "../types/ui/tabs.ts";
import { CvText } from "./cv-text.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { useTabTakeover } from "./use-tab-takeover.ts";
import { useDocumentTitle } from "./use-document-title.ts";

export function TabConflictScreen(
  { onTakeOver, onBrowseOnly }: TabConflictScreenProps,
) {
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const takeover = useTabTakeover(onTakeOver);
  useDocumentTitle(BROWSER_TAB_COPY.conflictTitle);
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div class="narrow">
      <header class="app-header">
        <div>
          <h1 ref={titleRef} class="screen-title" tabindex={-1}>
            <CvText text={BROWSER_TAB_COPY.conflictTitle} />
          </h1>
          <p class="screen-subtitle">
            <CvText text={BROWSER_TAB_COPY.conflictBody} />
          </p>
        </div>
      </header>
      <div class="card">
        <div class="actions">
          <TextButton
            className="filled-button"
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
        </div>
        {takeover.failed
          ? (
            <p class="field-error" role="alert">
              {BROWSER_TAB_COPY.takeoverFailed}
            </p>
          )
          : null}
      </div>
    </div>
  );
}
