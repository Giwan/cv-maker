import { assert, assertEquals } from "./assert.ts";
import { roundScript } from "../scripts/wizard-webview-harness.ts";

Deno.test("the webview harness round script is syntactically valid JavaScript", () => {
  let error: unknown = null;
  try {
    new Function(roundScript());
  } catch (caught) {
    error = caught;
  }
  assertEquals(error, null);
});

Deno.test("the webview harness round script targets the production name input", () => {
  const script = roundScript();
  assert(script.includes("#veld-basics-name"));
  assert(script.includes('getElementById("app")'));
});
