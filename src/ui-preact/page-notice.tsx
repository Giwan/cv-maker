import { CHECK_ICON_PATH, WARNING_ICON_PATH } from "../constants/icons.ts";
import { useStrings } from "./locale-context.ts";

import type { PageNoticeProps } from "../types/ui/preview.ts";
import { CvText } from "./cv-text.tsx";
import { Notice } from "./notice.tsx";

function multiPage(pageCount: number): boolean {
  return pageCount > 1;
}

export function PageNotice({ pageCount }: PageNoticeProps) {
  const strings = useStrings();
  if (multiPage(pageCount)) {
    return (
      <Notice iconPath={WARNING_ICON_PATH}>
        <p>
          <CvText text={strings.preview.pageCountWarningText(pageCount)} />
        </p>
      </Notice>
    );
  }
  return (
    <Notice iconPath={CHECK_ICON_PATH} ok>
      <p>
        <CvText text={strings.preview.singlePageText} />
      </p>
    </Notice>
  );
}
