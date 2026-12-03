import { CHECK_ICON_PATH } from "../../constants/fields.ts";

export function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      focusable="false"
    >
      <path d={CHECK_ICON_PATH} fill="currentColor" />
    </svg>
  );
}
