import { useStrings } from "./locale-context.ts";
import type { PwaUpdateNoticeProps } from "../types/pwa.ts";
import { FilledButton } from "./primitives/text-button.tsx";
import { CardHelp } from "./primitives/card-help.tsx";
import { CardTitle } from "./primitives/card.tsx";

export function PwaUpdateNotice(
  { controller, busy = false }: PwaUpdateNoticeProps,
) {
  const strings = useStrings();
  return (
    <aside class="pwa-update" aria-live="polite">
      <div>
        <CardTitle>{strings.pwa.title}</CardTitle>
        <CardHelp>{strings.pwa.body}</CardHelp>
      </div>
      <FilledButton
        label={busy ? strings.pwa.pendingAction : strings.pwa.action}
        disabled={busy}
        onClick={() => controller.applyUpdate()}
      />
    </aside>
  );
}
