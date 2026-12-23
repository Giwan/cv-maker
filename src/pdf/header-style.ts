import { HEADER_STYLE } from "../constants/pdf.ts";
import type { HeaderStyle } from "../types/pdf.ts";

export function isFullHeader(style: HeaderStyle): boolean {
  return style === HEADER_STYLE.full;
}
