import { PWA_UPDATE_COPY } from "../constants/pwa.ts";
import type { PwaUpdateNoticeProps } from "../types/pwa.ts";
import { FilledButton } from "./primitives/text-button.tsx";
import { CardHelp } from "./primitives/card-help.tsx";
import { CardTitle } from "./primitives/card.tsx";

export function PwaUpdateNotice(
  { controller, busy = false }: PwaUpdateNoticeProps,
) {
  return (
    <aside class="pwa-update" aria-live="polite">
      <div>
        <CardTitle>{PWA_UPDATE_COPY.title}</CardTitle>
        <CardHelp>{PWA_UPDATE_COPY.body}</CardHelp>
      </div>
      <FilledButton
        label={busy ? PWA_UPDATE_COPY.pendingAction : PWA_UPDATE_COPY.action}
        disabled={busy}
        onClick={() => controller.applyUpdate()}
      />
    </aside>
  );
}
