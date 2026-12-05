import { BOOT_COPY } from "../constants/finish.ts";
import type { BootErrorScreenProps } from "../types/ui/start.ts";
import { TextButton } from "./primitives/text-button.tsx";
import { useDocumentTitle } from "./use-document-title.ts";

export function BootErrorScreen({ message, onRetry }: BootErrorScreenProps) {
  useDocumentTitle(BOOT_COPY.title);
  return (
    <div class="narrow">
      <header class="app-header">
        <div>
          <h1 class="screen-title" tabindex={-1}>{BOOT_COPY.title}</h1>
        </div>
      </header>
      <div class="card card--error" role="alert">
        <p>{message}</p>
      </div>
      <div class="actions">
        <TextButton
          className="filled-button"
          label={BOOT_COPY.retryLabel}
          onClick={() => onRetry()}
        />
      </div>
    </div>
  );
}

export function BootLoading() {
  return <p class="loading" role="status">{BOOT_COPY.loadingText}</p>;
}
