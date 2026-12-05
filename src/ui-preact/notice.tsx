import type { NoticeProps } from "../types/ui/notice.ts";

function noticeClass(ok: boolean): string {
  return ok ? "notice notice--ok" : "notice";
}

function NoticeIcon({ path }: { path: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      focusable="false"
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
}

export function Notice({ iconPath, ok = false, children }: NoticeProps) {
  return (
    <div class={noticeClass(ok)} role="status">
      <NoticeIcon path={iconPath} />
      <div>{children}</div>
    </div>
  );
}
