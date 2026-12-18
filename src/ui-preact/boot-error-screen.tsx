import { useStrings } from "./locale-context.ts";
import type { BootErrorScreenProps } from "../types/ui/start.ts";
import { FilledButton } from "./primitives/text-button.tsx";
import { useDocumentTitle } from "./use-document-title.ts";
import { Actions } from "./primitives/actions.tsx";
import { ErrorCard } from "./primitives/card.tsx";
import { Loading } from "./primitives/loading.tsx";
import { ScreenTitle } from "./primitives/screen-title.tsx";
import { NarrowScreen, ScreenHeader } from "./primitives/screen.tsx";

export function BootErrorScreen({ message, onRetry }: BootErrorScreenProps) {
  const strings = useStrings();
  useDocumentTitle(strings.boot.title);
  return (
    <NarrowScreen>
      <ScreenHeader>
        <div>
          <ScreenTitle>{strings.boot.title}</ScreenTitle>
        </div>
      </ScreenHeader>
      <ErrorCard>
        <p>{message}</p>
      </ErrorCard>
      <Actions>
        <FilledButton
          label={strings.boot.retryLabel}
          onClick={() => onRetry()}
        />
      </Actions>
    </NarrowScreen>
  );
}

export function BootLoading() {
  const strings = useStrings();
  return <Loading>{strings.boot.loadingText}</Loading>;
}
