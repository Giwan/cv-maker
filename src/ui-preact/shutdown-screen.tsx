import { useEffect, useRef } from "preact/hooks";
import { APP_EYEBROW } from "../constants/fields.ts";
import { SHUTDOWN_COPY } from "../constants/shutdown.ts";
import { isPresent } from "../guards.ts";
import type { ShutdownScreenProps } from "../types/ui/shutdown.ts";
import { TextButton } from "./primitives/text-button.tsx";
import { useDocumentTitle } from "./use-document-title.ts";

function ShutdownHeader() {
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  useDocumentTitle(SHUTDOWN_COPY.title);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <header class="app-header">
      <div>
        <p class="eyebrow">{APP_EYEBROW}</p>
        <h1 ref={titleRef} class="screen-title" tabindex={-1}>
          {SHUTDOWN_COPY.title}
        </h1>
        <p class="screen-subtitle">{SHUTDOWN_COPY.subtitle}</p>
      </div>
    </header>
  );
}

export function ShutdownScreen(
  { hasAnswers, error, onClose, onBack }: ShutdownScreenProps,
) {
  const help = hasAnswers ? SHUTDOWN_COPY.wipeHelp : SHUTDOWN_COPY.emptyHelp;
  return (
    <div class="narrow">
      <ShutdownHeader />
      <div class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">{SHUTDOWN_COPY.cardTitle}</h2>
            <p class="card-help">{help}</p>
          </div>
        </div>
        <div class="actions actions--stack">
          <TextButton
            className="filled-button"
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
        </div>
      </div>
      {isPresent(error)
        ? <p class="field-error" role="alert">{error}</p>
        : null}
    </div>
  );
}
