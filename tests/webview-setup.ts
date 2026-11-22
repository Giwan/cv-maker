import { browserConstants } from "../src/ui-constants.ts";

(
  globalThis as unknown as { cvConstants: Record<string, unknown> }
).cvConstants = browserConstants();
