import { assertEquals } from "./assert.ts";
import { codedErrorDetail } from "../src/coded-error.ts";
import { RUNTIME_KIND } from "../src/constants/runtime.ts";
import { defaultQuestions } from "../src/questions.ts";
import {
  assertRuntimeCapabilities,
  detectRuntime,
} from "../src/runtime/detect-runtime.ts";

Deno.test("runtime detection treats missing and empty bindings as browser", () => {
  assertEquals(detectRuntime(null), {
    kind: RUNTIME_KIND.browser,
    bindings: null,
  });
  assertEquals(detectRuntime({}), {
    kind: RUNTIME_KIND.browser,
    bindings: null,
  });
});

Deno.test("runtime detection keeps partial desktop bindings explicit", () => {
  const runtime = detectRuntime({
    saveConcept: () => Promise.resolve({ ok: true }),
  });

  assertEquals(runtime.kind, RUNTIME_KIND.desktop);
});

Deno.test("runtime capabilities reject incomplete desktop bindings", () => {
  const runtime = detectRuntime({
    saveConcept: () => Promise.resolve({ ok: true }),
  });
  let code: unknown = null;

  try {
    assertRuntimeCapabilities(runtime);
  } catch (error) {
    code = codedErrorDetail(error)?.code;
  }

  assertEquals(code, "runtime-unavailable");
});

Deno.test("runtime capabilities accept the complete desktop core", () => {
  const runtime = detectRuntime({
    saveConcept: () => Promise.resolve({ ok: true }),
    loadState: () =>
      Promise.resolve({
        questions: defaultQuestions(),
        concept: null,
        appVersion: "test",
      }),
    clearConcept: () => Promise.resolve({ ok: true }),
    closeApp: () => Promise.resolve({ ok: true }),
    setUiLocale: () => Promise.resolve({ ok: true }),
  });

  assertRuntimeCapabilities(runtime);
});
