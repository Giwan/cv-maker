import { WEBKIT_TABINDEX } from "../../constants/fields.ts";
import { APP_MAIN_ID } from "../../constants/ui.ts";
import { useStrings } from "../locale-context.ts";

export function SkipLink() {
  const strings = useStrings();
  return (
    <a class="skip-link" href={`#${APP_MAIN_ID}`} tabindex={WEBKIT_TABINDEX}>
      {strings.common.skipLink}
    </a>
  );
}
