import { assert, assertEquals } from "./assert.ts";
import { roundScript } from "../scripts/probe-webview-harness.ts";

Deno.test("the webview harness round script is syntactically valid JavaScript", () => {
  let error: unknown = null;
  try {
    new Function(roundScript());
  } catch (caught) {
    error = caught;
  }
  assertEquals(error, null);
});

Deno.test("the webview harness round script targets the first text input", () => {
  const script = roundScript();
  assert(script.includes('input[type="text"]'));
  assert(script.includes("probe-root"));
});
