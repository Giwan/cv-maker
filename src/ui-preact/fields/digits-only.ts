import { YEAR_INPUT_LENGTH } from "../../constants/fields.ts";

export function digitsOnly(text: string): string {
  return text.replace(/[^0-9]/g, "").slice(0, YEAR_INPUT_LENGTH);
}
