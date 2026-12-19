import { ARIA_ROLE, UI_CLASS } from "../constants/ui.ts";
import { isPresent } from "../guards.ts";
import type { NoticeIconProps, NoticeProps } from "../types/ui/notice.ts";
import { Icon } from "./primitives/icon.tsx";

function noticeClass(ok: boolean): string {
  return ok ? `${UI_CLASS.notice} ${UI_CLASS.noticeOk}` : UI_CLASS.notice;
}

function NoticeIcon({ path }: NoticeIconProps) {
  if (!isPresent(path)) return null;
  return <Icon path={path} size={20} />;
}

export function Notice({ iconPath, ok = false, children }: NoticeProps) {
  return (
    <div class={noticeClass(ok)} role={ARIA_ROLE.status}>
      <NoticeIcon path={iconPath} />
      <div>{children}</div>
    </div>
  );
}
