import { ARIA_ROLE, UI_CLASS } from "../constants/ui.ts";
import { isPresent } from "../guards.ts";
import type { NoticeProps } from "../types/ui/notice.ts";
import { Icon } from "./primitives/icon.tsx";

function noticeClass(ok: boolean): string {
  return ok ? `${UI_CLASS.notice} ${UI_CLASS.noticeOk}` : UI_CLASS.notice;
}

export function Notice({ iconPath, ok = false, children }: NoticeProps) {
  return (
    <div class={noticeClass(ok)} role={ARIA_ROLE.status}>
      {isPresent(iconPath) ? <Icon path={iconPath} size={20} /> : null}
      <div>{children}</div>
    </div>
  );
}
