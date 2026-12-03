import { assert, assertEquals } from "./assert.ts";
import {
  findComments,
  findMisplacedTypes,
  findRawEmptyChecks,
  findRawStringComparisons,
  isScannableSourceFile,
} from "./source-scan.ts";

Deno.test("the typecheck configuration is ready for preact tsx files", async () => {
  const config = JSON.parse(await Deno.readTextFile("deno.json")) as {
    compilerOptions: Record<string, unknown>;
    tasks: Record<string, string>;
  };

  assertEquals(config.compilerOptions.jsx, "react-jsx");
  assertEquals(config.compilerOptions.jsxImportSource, "preact");
  assertEquals(config.tasks.check, "deno check main.ts src scripts tests");
});

Deno.test("tsx files are scannable source files", () => {
  assert(isScannableSourceFile("component.tsx"));
  assert(isScannableSourceFile("component.ts"));
  assert(isScannableSourceFile("component.js"));
  assertEquals(isScannableSourceFile("component.css"), false);
});

Deno.test("the scanner recognises types and interfaces in tsx outside src/types", () => {
  const violations = findMisplacedTypes([
    { path: "src/probe.tsx", text: "type LocalProps = {};" },
    { path: "src/probe.tsx", text: "interface OtherProps {}" },
    { path: "src/types/probe.tsx", text: "export type Allowed = {};" },
    {
      path: "src/probe.tsx",
      text: "import type {\n  LocalProps,\n} from './types.ts';",
    },
  ]);

  assertEquals(violations.length, 2);
  assertEquals(violations[0].line, 1);
  assertEquals(violations[1].line, 1);
});

Deno.test("a single-line type import does not hide later type declarations", () => {
  const violations = findMisplacedTypes([
    {
      path: "src/probe.ts",
      text: 'import type { Foo } from "./types.ts";\ntype Local = Foo;',
    },
  ]);

  assertEquals(violations.length, 1);
  assertEquals(violations[0].line, 2);
});

Deno.test("the scanner recognises comments in tsx fixtures", () => {
  const violations = findComments([
    { path: "src/probe.tsx", text: "// uitleg\nexport const view = null;" },
    { path: "src/probe.tsx", text: "/* blok */\nexport const view = null;" },
    {
      path: "src/probe.tsx",
      text: "{/* jsx-blok */}\nexport const view = null;",
    },
  ]);

  assertEquals(violations.length, 3);
});

Deno.test("the scanner recognises loose comparisons in tsx fixtures", () => {
  const violations = findRawStringComparisons([
    { path: "src/probe.tsx", text: 'if (kind === "group") return null;' },
    {
      path: "src/probe.tsx",
      text: 'if (typeof kind === "string") return null;',
    },
  ]);

  assertEquals(violations.length, 1);
});

Deno.test("the scanner recognises bare empty checks in tsx fixtures", () => {
  const violations = findRawEmptyChecks([
    { path: "src/probe.tsx", text: "if (items.length === 0) return null;" },
    { path: "src/probe.tsx", text: "if (items.length > 1) return null;" },
  ]);

  assertEquals(violations.length, 1);
});
