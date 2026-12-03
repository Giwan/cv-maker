import {
  pageCountWarningText,
  PREVIEW_SINGLE_PAGE_TEXT,
  WARNING_ICON_PATH,
} from "../constants/preview.ts";
import { CHECK_ICON_PATH } from "../constants/fields.ts";
import type { PageNoticeProps } from "../types/ui/preview.ts";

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

export function PageNotice({ pageCount }: PageNoticeProps) {
  if (pageCount > 1) {
    return (
      <div class="notice" role="status">
        <NoticeIcon path={WARNING_ICON_PATH} />
        <p>{pageCountWarningText(pageCount)}</p>
      </div>
    );
  }
  return (
    <div class="notice notice--ok" role="status">
      <NoticeIcon path={CHECK_ICON_PATH} />
      <p>{PREVIEW_SINGLE_PAGE_TEXT}</p>
    </div>
  );
}
