import { ARROW_DROP_DOWN_ICON_PATH } from "../constants/icons.ts";
import { Icon } from "./primitives/icon.tsx";

export function EditorDisclosure() {
  return (
    <Icon
      path={ARROW_DROP_DOWN_ICON_PATH}
      size={16}
      className="editor-disclosure"
    />
  );
}
