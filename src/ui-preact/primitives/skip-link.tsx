import { WEBKIT_TABINDEX } from "../../constants/fields.ts";
import { APP_MAIN_ID, SKIP_LINK_LABEL } from "../../constants/ui.ts";

export function SkipLink() {
  return (
    <a class="skip-link" href={`#${APP_MAIN_ID}`} tabindex={WEBKIT_TABINDEX}>
      {SKIP_LINK_LABEL}
    </a>
  );
}
