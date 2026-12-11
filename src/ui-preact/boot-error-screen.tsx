import { BOOT_COPY } from "../constants/finish.ts";
import type { BootErrorScreenProps } from "../types/ui/start.ts";
import { FilledButton } from "./primitives/text-button.tsx";
import { useDocumentTitle } from "./use-document-title.ts";
import { Actions } from "./primitives/actions.tsx";
import { ErrorCard } from "./primitives/card.tsx";
import { Loading } from "./primitives/loading.tsx";
import { ScreenTitle } from "./primitives/screen-title.tsx";
import { NarrowScreen, ScreenHeader } from "./primitives/screen.tsx";

export function BootErrorScreen({ message, onRetry }: BootErrorScreenProps) {
  useDocumentTitle(BOOT_COPY.title);
  return (
    <NarrowScreen>
      <ScreenHeader>
        <div>
          <ScreenTitle>{BOOT_COPY.title}</ScreenTitle>
        </div>
      </ScreenHeader>
      <ErrorCard>
        <p>{message}</p>
      </ErrorCard>
      <Actions>
        <FilledButton
          label={BOOT_COPY.retryLabel}
          onClick={() => onRetry()}
        />
      </Actions>
    </NarrowScreen>
  );
}

export function BootLoading() {
  return <Loading>{BOOT_COPY.loadingText}</Loading>;
}
