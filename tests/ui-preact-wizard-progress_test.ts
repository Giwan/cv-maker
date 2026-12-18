import { assertEquals } from "./assert.ts";
import { isFinalStep } from "../src/ui-preact/wizard-progress.ts";

Deno.test("isFinalStep recognises only the last step position", () => {
  assertEquals(isFinalStep(1, 3), false);
  assertEquals(isFinalStep(2, 3), true);
});
