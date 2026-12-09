import {
  pageCountWarningText,
  PREVIEW_SINGLE_PAGE_TEXT,
  WARNING_ICON_PATH,
} from "../constants/preview.ts";
import { CHECK_ICON_PATH } from "../constants/fields.ts";
import type { PageNoticeProps } from "../types/ui/preview.ts";
import { CvText } from "./cv-text.tsx";
import { Notice } from "./notice.tsx";

function multiPage(pageCount: number): boolean {
  return pageCount > 1;
}

export function PageNotice({ pageCount }: PageNoticeProps) {
  if (multiPage(pageCount)) {
    return (
      <Notice iconPath={WARNING_ICON_PATH}>
        <p>
          <CvText text={pageCountWarningText(pageCount)} />
        </p>
      </Notice>
    );
  }
  return (
    <Notice iconPath={CHECK_ICON_PATH} ok>
      <p>
        <CvText text={PREVIEW_SINGLE_PAGE_TEXT} />
      </p>
    </Notice>
  );
}
