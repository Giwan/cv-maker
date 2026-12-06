import { PWA_UPDATE_COPY } from "../constants/pwa.ts";
import type { PwaUpdateNoticeProps } from "../types/pwa.ts";
import { TextButton } from "./primitives/text-button.tsx";

export function PwaUpdateNotice(
  { controller, busy = false }: PwaUpdateNoticeProps,
) {
  return (
    <aside class="pwa-update" aria-live="polite">
      <div>
        <h2 class="card-title">{PWA_UPDATE_COPY.title}</h2>
        <p class="card-help">{PWA_UPDATE_COPY.body}</p>
      </div>
      <TextButton
        className="filled-button"
        label={busy ? PWA_UPDATE_COPY.pendingAction : PWA_UPDATE_COPY.action}
        disabled={busy}
        onClick={() => controller.applyUpdate()}
      />
    </aside>
  );
}
