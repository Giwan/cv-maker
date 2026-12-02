import { ANSWER_NO, ANSWER_YES, PRESENT } from "./constants/answers.ts";
import { BINDING } from "./constants/bindings.ts";
import {
  MIME_JPEG,
  MIME_PDF,
  MIME_PNG,
  PHOTO_MIME_TYPES,
} from "./constants/media.ts";
import { MAX_PDF_BYTES } from "./constants/pdf.ts";
import {
  OPTION_QUESTION_TYPES,
  QUESTION_TYPE,
  QUESTION_TYPES,
  TRANSFORM,
} from "./constants/questions.ts";
import { QID } from "./constants/qids.ts";
import { SCHEMA_VERSION } from "./constants/schema.ts";
import { SCREEN } from "./constants/screens.ts";
import { BYTES_KEY } from "./constants/transport.ts";
import {
  DIALOG_KEY,
  PREVIEW_SUBTITLE,
  PREVIEW_TITLE,
  TOAST_KIND,
} from "./constants/ui.ts";

export function browserConstants(): Record<string, unknown> {
  return {
    QUESTION_TYPE,
    QUESTION_TYPES,
    OPTION_QUESTION_TYPES,
    TRANSFORM,
    SCREEN,
    ANSWER_YES,
    ANSWER_NO,
    PRESENT,
    BINDING,
    QID,
    MIME_JPEG,
    MIME_PNG,
    MIME_PDF,
    MAX_PDF_BYTES,
    PHOTO_MIME_TYPES,
    SCHEMA_VERSION,
    BYTES_KEY,
    PREVIEW_TITLE,
    PREVIEW_SUBTITLE,
    TOAST_KIND,
    DIALOG_KEY,
  };
}

export function renderConstantsScript(): string {
  const values = JSON.stringify(browserConstants(), null, 2);
  return `(() => {
  "use strict";
  globalThis.cvConstants = ${values};
})();
`;
}
