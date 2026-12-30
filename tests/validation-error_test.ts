import { assertEquals } from "./assert.ts";
import { UI_ERROR } from "../src/constants/errors.ts";
import { VALIDATION_ERROR } from "../src/constants/validation.ts";
import {
  firstValidationError,
  validationErrorFromDetail,
  validationFailureError,
} from "../src/validation-error.ts";

Deno.test("firstValidationError: returns the first error or the unknown fallback", () => {
  const first = { path: "a", code: VALIDATION_ERROR.qidRequired };
  assertEquals(
    firstValidationError([first, {
      path: "b",
      code: VALIDATION_ERROR.unknown,
    }]),
    first,
  );
  assertEquals(firstValidationError([]), {
    path: "",
    code: VALIDATION_ERROR.unknown,
  });
});

Deno.test("validationFailureError: attaches the first error as detail", () => {
  const error = validationFailureError(UI_ERROR.invalidConcept, [
    { path: "steps", code: VALIDATION_ERROR.stepObject },
  ]);
  assertEquals(error.code, UI_ERROR.invalidConcept);
  assertEquals(error.detail, {
    path: "steps",
    code: VALIDATION_ERROR.stepObject,
  });
});

Deno.test("validationErrorFromDetail: rejects values that are not valid errors", () => {
  assertEquals(validationErrorFromDetail(null), null);
  assertEquals(validationErrorFromDetail("error"), null);
  assertEquals(validationErrorFromDetail(42), null);
  assertEquals(
    validationErrorFromDetail({ code: VALIDATION_ERROR.unknown }),
    null,
  );
  assertEquals(
    validationErrorFromDetail({ path: 7, code: VALIDATION_ERROR.unknown }),
    null,
  );
  assertEquals(
    validationErrorFromDetail({ path: "a", code: "not-a-code" }),
    null,
  );
});

Deno.test("validationErrorFromDetail: decodes an error without params", () => {
  assertEquals(
    validationErrorFromDetail({ path: "a", code: VALIDATION_ERROR.unknown }),
    { path: "a", code: VALIDATION_ERROR.unknown },
  );
  assertEquals(
    validationErrorFromDetail({
      path: "a",
      code: VALIDATION_ERROR.unknown,
      params: "not-a-record",
    }),
    { path: "a", code: VALIDATION_ERROR.unknown },
  );
  assertEquals(
    validationErrorFromDetail({
      path: "a",
      code: VALIDATION_ERROR.unknown,
      params: {},
    }),
    { path: "a", code: VALIDATION_ERROR.unknown },
  );
});

Deno.test("validationErrorFromDetail: decodes an error with valid params", () => {
  assertEquals(
    validationErrorFromDetail({
      path: "questions[0]",
      code: VALIDATION_ERROR.qidRequired,
      params: { expected: 3, qid: "name", type: "text" },
    }),
    {
      path: "questions[0]",
      code: VALIDATION_ERROR.qidRequired,
      params: { expected: 3, qid: "name", type: "text" },
    },
  );
  assertEquals(
    validationErrorFromDetail({
      path: "questions[0]",
      code: VALIDATION_ERROR.qidRequired,
      params: { qid: "name", expected: "not-a-number" },
    }),
    {
      path: "questions[0]",
      code: VALIDATION_ERROR.qidRequired,
      params: { qid: "name" },
    },
  );
});
